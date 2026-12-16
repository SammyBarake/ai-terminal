import PQueue from "p-queue";
import { httpGet, type HttpOptions, type HttpResult } from "./http.ts";
import { PUBLIC_DATA_DIR, dataPath, nowIso, readJson, writeHistory, writeJson } from "./io.ts";
import { mergeCatalogs } from "./merge.ts";
import type { NewsItem, StatusSnapshot } from "./normalize/schemas.ts";
import { parsers } from "./parsers/index.ts";
import { SOURCES } from "./sources.ts";
import { loadState, saveState } from "./state.ts";
import type { Cadence, ParseOutput, SourceDef, SourceStatusRow } from "./types.ts";
import path from "node:path";

/**
 * Ingest entrypoint.
 *   npm run ingest                      all sources
 *   npm run ingest -- --cadence daily   one cadence tier
 *   npm run ingest -- --only litellm,openrouter
 *   npm run ingest -- --force           ignore ETag/Last-Modified
 *   npm run ingest -- --list
 */

interface Args {
  cadence: Cadence | "all";
  only: string[] | null;
  category: string | null;
  force: boolean;
  list: boolean;
  concurrency: number;
}

function parseArgs(argv: string[]): Args {
  const a: Args = { cadence: "all", only: null, category: null, force: false, list: false, concurrency: 4 };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    if (v === "--cadence") a.cadence = argv[++i] as Args["cadence"];
    else if (v === "--only") a.only = argv[++i].split(",").map((s) => s.trim());
    else if (v === "--category") a.category = argv[++i];
    else if (v === "--force") a.force = true;
    else if (v === "--list") a.list = true;
    else if (v === "--concurrency") a.concurrency = Number(argv[++i]);
  }
  return a;
}

interface RunRow {
  id: string;
  outcome: "ok" | "unchanged" | "failed" | "skipped";
  ms: number;
  bytes?: number;
  summary?: string;
  error?: string;
}

const NEWS_WINDOW_DAYS = 45;
const NEWS_MAX_ITEMS = 4000;

async function runSource(source: SourceDef, force: boolean): Promise<{ row: RunRow; out: ParseOutput | null }> {
  const started = Date.now();
  const state = loadState(source.id);
  const fetchedAt = nowIso();
  const parser = parsers[source.parser];
  if (!parser) {
    return { row: { id: source.id, outcome: "failed", ms: 0, error: `no parser '${source.parser}'` }, out: null };
  }

  try {
    let primary: HttpResult | null = null;
    if (source.fetchPrimary !== false) {
      const useConditional = !force && !!(state.etag || state.lastModified);
      primary = await httpGet(source.url, {
        accept: source.accept,
        maxBytes: source.maxBytes,
        conditional: useConditional ? { etag: state.etag, lastModified: state.lastModified } : undefined,
      });
      if (primary.notModified) {
        saveState(source.id, { ...state, fetchedAt, lastStatus: 304, consecutiveFailures: 0, staleSince: null, lastError: null });
        return { row: { id: source.id, outcome: "unchanged", ms: Date.now() - started }, out: null };
      }
      // Some CDNs ignore conditionals; treat an identical body as unchanged too.
      if (!force && state.hash && primary.hash === state.hash) {
        saveState(source.id, { ...state, fetchedAt, lastStatus: primary.status, etag: primary.etag ?? state.etag, lastModified: primary.lastModified ?? state.lastModified, consecutiveFailures: 0, staleSince: null, lastError: null });
        return { row: { id: source.id, outcome: "unchanged", ms: Date.now() - started, bytes: primary.bytes }, out: null };
      }
    }

    const get = (url: string, opts?: HttpOptions) => httpGet(url, opts);
    const out = await parser({ source, primary, fetchedAt, get, force });

    for (const o of out.outputs ?? []) {
      writeJson(dataPath(o.file), o.data);
      if (o.history) writeHistory(o.historyKey ?? source.id, o.data);
    }

    saveState(source.id, {
      ...state,
      etag: primary?.etag ?? state.etag,
      lastModified: primary?.lastModified ?? state.lastModified,
      hash: primary?.hash ?? state.hash,
      bytes: primary?.bytes ?? state.bytes,
      fetchedAt,
      lastChangedAt: fetchedAt,
      lastStatus: primary?.status ?? 200,
      finalUrl: primary?.finalUrl ?? state.finalUrl,
      consecutiveFailures: 0,
      staleSince: null,
      lastError: null,
      lastSummary: out.summary,
    });
    return { row: { id: source.id, outcome: "ok", ms: Date.now() - started, bytes: primary?.bytes, summary: out.summary }, out };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    saveState(source.id, {
      ...state,
      fetchedAt,
      consecutiveFailures: state.consecutiveFailures + 1,
      staleSince: state.staleSince ?? state.lastChangedAt ?? fetchedAt,
      lastError: message,
    });
    return { row: { id: source.id, outcome: "failed", ms: Date.now() - started, error: message }, out: null };
  }
}

function mergeNews(fresh: NewsItem[]): { total: number; added: number } {
  const file = dataPath("news", "items.json");
  const existing = readJson<{ items: NewsItem[] }>(file, { items: [] }).items;
  const byId = new Map(existing.map((i) => [i.id, i]));
  let added = 0;
  for (const item of fresh) {
    if (!byId.has(item.id)) added++;
    // keep the earliest fetchedAt so "first seen" is stable
    const prev = byId.get(item.id);
    byId.set(item.id, prev ? { ...item, fetchedAt: prev.fetchedAt } : item);
  }
  const cutoff = Date.now() - NEWS_WINDOW_DAYS * 86_400_000;
  const items = [...byId.values()]
    .filter((i) => {
      const t = Date.parse(i.publishedAt ?? i.fetchedAt);
      return Number.isNaN(t) || t >= cutoff;
    })
    .sort((a, b) => Date.parse(b.publishedAt ?? b.fetchedAt) - Date.parse(a.publishedAt ?? a.fetchedAt))
    .slice(0, NEWS_MAX_ITEMS);
  writeJson(file, { generatedAt: nowIso(), count: items.length, items });
  return { total: items.length, added };
}

function mergeStatus(fresh: StatusSnapshot[]): number {
  const file = dataPath("status", "latest.json");
  const existing = readJson<{ pages: StatusSnapshot[] }>(file, { pages: [] }).pages;
  const byId = new Map(existing.map((p) => [p.id, p]));
  for (const p of fresh) byId.set(p.id, p);
  const pages = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  writeJson(file, { generatedAt: nowIso(), pages });
  return pages.length;
}

function writeRegistry(): void {
  const rows: SourceStatusRow[] = SOURCES.map((s) => {
    const st = loadState(s.id);
    return {
      id: s.id,
      name: s.name,
      category: s.category,
      cadence: s.cadence,
      kind: s.kind,
      url: s.url,
      homepage: s.homepage,
      docs: s.docs,
      licence: s.licence,
      attribution: s.attribution,
      attributionRequired: s.attributionRequired,
      enabled: s.enabled !== false,
      notes: s.notes,
      fetchedAt: st.fetchedAt,
      lastChangedAt: st.lastChangedAt,
      lastStatus: st.lastStatus,
      consecutiveFailures: st.consecutiveFailures,
      staleSince: st.staleSince,
      lastError: st.lastError,
      lastSummary: st.lastSummary,
      finalUrl: st.finalUrl,
    };
  });
  writeJson(dataPath("sources.json"), { generatedAt: nowIso(), sources: rows });
  writeJson(path.join(PUBLIC_DATA_DIR, "attribution.json"), {
    generatedAt: nowIso(),
    entries: SOURCES.filter((s) => s.enabled !== false).map((s) => ({
      id: s.id,
      name: s.name,
      homepage: s.homepage ?? s.url,
      licence: s.licence,
      attribution: s.attribution ?? null,
      required: s.attributionRequired,
    })),
  });
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  let selected = SOURCES.filter((s) => s.enabled !== false);
  if (args.cadence !== "all") selected = selected.filter((s) => s.cadence === args.cadence);
  if (args.category) selected = selected.filter((s) => s.category === args.category);
  if (args.only) selected = SOURCES.filter((s) => args.only!.includes(s.id));

  if (args.list) {
    for (const s of selected) console.log(`${s.id.padEnd(32)} ${s.cadence.padEnd(9)} ${s.category.padEnd(11)} ${s.url}`);
    return;
  }

  console.log(`[ingest] ${selected.length} sources (cadence=${args.cadence}${args.force ? ", force" : ""})`);
  const queue = new PQueue({ concurrency: args.concurrency });
  const rows: RunRow[] = [];
  const news: NewsItem[] = [];
  const status: StatusSnapshot[] = [];
  let catalogChanged = false;

  await Promise.all(
    selected.map((source) =>
      queue.add(async () => {
        const { row, out } = await runSource(source, args.force);
        rows.push(row);
        const tag = row.outcome === "ok" ? " ok " : row.outcome === "unchanged" ? "304 " : "FAIL";
        const size = row.bytes ? ` ${(row.bytes / 1024).toFixed(0)} KB` : "";
        console.log(`[${tag}] ${source.id.padEnd(30)} ${String(row.ms).padStart(6)} ms${size}  ${row.summary ?? row.error ?? ""}`);
        if (out?.news) news.push(...out.news);
        if (out?.status) status.push(out.status);
        if (out && (source.category === "models" || source.category === "pricing")) catalogChanged = true;
      }),
    ),
  );

  const newsStats = news.length ? mergeNews(news) : null;
  const statusPages = status.length ? mergeStatus(status) : null;
  const mergeStats = catalogChanged ? mergeCatalogs() : null;
  writeRegistry();

  const runLog = readJson<unknown[]>(dataPath("ingest_runs.json"), []);
  runLog.push({
    at: nowIso(),
    cadence: args.cadence,
    ok: rows.filter((r) => r.outcome === "ok").length,
    unchanged: rows.filter((r) => r.outcome === "unchanged").length,
    failed: rows.filter((r) => r.outcome === "failed").map((r) => r.id),
    news: newsStats,
    statusPages,
    merge: mergeStats,
  });
  writeJson(dataPath("ingest_runs.json"), runLog.slice(-200));

  const failed = rows.filter((r) => r.outcome === "failed");
  console.log(
    `[ingest] done: ${rows.length - failed.length}/${rows.length} sources ok` +
      (newsStats ? `; news ${newsStats.added} new / ${newsStats.total} kept` : "") +
      (mergeStats ? `; merged ${mergeStats.models} models, ${mergeStats.prices} prices, ${mergeStats.priceChanges} price changes` : ""),
  );
  if (failed.length) console.log(`[ingest] failed: ${failed.map((f) => f.id).join(", ")}`);
  // Exit 0 even with partial failures so CI commits what did succeed.
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
