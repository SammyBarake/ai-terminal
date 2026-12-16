import fs from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { classifyKind, splitModelId } from "../ingest/aliases.ts";
import { HttpError, httpGet } from "../ingest/http.ts";
import { dataPath, perTokenToPerMillion, readJson, writeJson } from "../ingest/io.ts";
import { cacheDir, cachedDownload, flagNumber, fmtBytes, parseFlags } from "./common.ts";

/**
 * One-off backfill of LiteLLM price history into data/price_changes.json.
 *
 *   npm run backfill:litellm
 *   npm run backfill:litellm -- --months 18 --step-days 7
 *   GITHUB_TOKEN=ghp_... npm run backfill:litellm -- --step-days 1
 *
 * model_prices_and_context_window.json (MIT) has thousands of commits. We list
 * them through the GitHub commits API (100 per page; anonymous budget is 60
 * requests/hour, so ~18 months of listing fits with margin and a GITHUB_TOKEN
 * raises it to 5,000), keep the newest commit of each `--step-days` bucket,
 * fetch the raw file at each sampled SHA from raw.githubusercontent.com (not
 * subject to the API quota; cached locally), and diff `input_cost_per_token`
 * / `output_cost_per_token` of chat models between consecutive samples. Each
 * difference becomes a row in the same shape merge.ts appends on every
 * ingest, dated with the commit timestamp. Re-runs are idempotent: a row is
 * identified by (modelId, source, provider, upstreamId, field, detectedAt).
 */

const REPO = "BerriAI/litellm";
const FILE = "model_prices_and_context_window.json";
const API = `https://api.github.com/repos/${REPO}/commits`;
const CHANGES_FILE = dataPath("price_changes.json");

interface CommitListItem {
  sha: string;
  commit: { committer?: { date?: string }; author?: { date?: string } };
}

interface Sample {
  sha: string;
  date: string;
}

interface LiteLlmEntry {
  litellm_provider?: string;
  mode?: string;
  input_cost_per_token?: number | string;
  output_cost_per_token?: number | string;
}

interface PricePoint {
  modelId: string;
  provider: string;
  inputPerM: number | null;
  outputPerM: number | null;
}

interface PriceChangeRow {
  modelId: string;
  source: string;
  provider: string;
  upstreamId: string;
  field: string;
  before: number | null;
  after: number | null;
  detectedAt: string;
  sourceUrl: string;
}

function githubHeaders(): Record<string, string> {
  const h: Record<string, string> = { "X-GitHub-Api-Version": "2022-11-28" };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function rateLimitRemaining(): Promise<number | null> {
  try {
    const res = await httpGet("https://api.github.com/rate_limit", { accept: "application/vnd.github+json", headers: githubHeaders() });
    const j = res.json<{ resources?: { core?: { remaining?: number; reset?: number } } }>();
    const core = j.resources?.core;
    if (core?.remaining !== undefined) {
      const reset = core.reset ? new Date(core.reset * 1000).toISOString() : "?";
      console.log(`[litellm] GitHub API budget: ${core.remaining} requests remaining (resets ${reset})`);
      return core.remaining;
    }
  } catch {
    /* unauthenticated fallback below */
  }
  return null;
}

async function listCommits(sinceIso: string, maxPages: number): Promise<CommitListItem[]> {
  // The listing is cached for the day so a re-run (e.g. after another process
  // rewrote price_changes.json) spends none of the hourly API budget.
  const listingCache = path.join(cacheDir("litellm"), `commits-${sinceIso.slice(0, 10)}-${new Date().toISOString().slice(0, 10)}.json`);
  const cachedList = readJson<CommitListItem[] | null>(listingCache, null);
  if (cachedList?.length) {
    console.log(`[litellm] using cached commit listing (${cachedList.length} commits)`);
    return cachedList;
  }
  const all: CommitListItem[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const url = `${API}?path=${FILE}&per_page=100&since=${encodeURIComponent(sinceIso)}&page=${page}`;
    let items: CommitListItem[];
    try {
      items = (await httpGet(url, { accept: "application/vnd.github+json", headers: githubHeaders() })).json<CommitListItem[]>();
    } catch (err) {
      if (err instanceof HttpError && (err.status === 403 || err.status === 429)) {
        console.warn(`[litellm] GitHub API quota exhausted after ${page - 1} page(s); continuing with ${all.length} commits. Set GITHUB_TOKEN for more.`);
        break;
      }
      throw err;
    }
    all.push(...items);
    process.stdout.write(`[litellm] listed page ${page}: ${items.length} commits (oldest ${items.at(-1)?.commit.committer?.date ?? "?"})\n`);
    if (items.length < 100) break;
  }
  if (all.length) writeJson(listingCache, all.map((c) => ({ sha: c.sha, commit: { committer: { date: c.commit.committer?.date } } })));
  return all;
}

/** Newest commit in each `stepDays` bucket counted back from now, oldest first. */
function sampleCommits(commits: CommitListItem[], stepDays: number, maxSamples: number): Sample[] {
  const bucketMs = stepDays * 86_400_000;
  const now = Date.now();
  const buckets = new Map<number, Sample>();
  for (const c of commits) {
    const date = c.commit.committer?.date ?? c.commit.author?.date;
    if (!date) continue;
    const t = Date.parse(date);
    if (!Number.isFinite(t)) continue;
    const b = Math.floor((now - t) / bucketMs);
    const cur = buckets.get(b);
    if (!cur || date > cur.date) buckets.set(b, { sha: c.sha, date });
  }
  const samples = [...buckets.values()].sort((a, b) => a.date.localeCompare(b.date));
  return samples.slice(-maxSamples);
}

function chatPrices(data: Record<string, LiteLlmEntry>): Map<string, PricePoint> {
  const out = new Map<string, PricePoint>();
  for (const [key, e] of Object.entries(data)) {
    if (key === "sample_spec" || !e || typeof e !== "object") continue;
    const provider = (e.litellm_provider ?? "unknown").toLowerCase();
    const { creator, slug } = splitModelId(key, provider);
    if (classifyKind(e.mode, slug) !== "chat") continue;
    if (e.input_cost_per_token === undefined && e.output_cost_per_token === undefined) continue;
    out.set(key, {
      modelId: `${creator}/${slug}`,
      provider,
      inputPerM: perTokenToPerMillion(e.input_cost_per_token),
      outputPerM: perTokenToPerMillion(e.output_cost_per_token),
    });
  }
  return out;
}

async function loadSample(s: Sample): Promise<Map<string, PricePoint> | null> {
  const local = path.join(cacheDir("litellm"), `${s.sha}.json`);
  const url = `https://raw.githubusercontent.com/${REPO}/${s.sha}/${FILE}`;
  const dl = await cachedDownload(url, local, { accept: "application/json", maxBytes: 64 * 1024 * 1024, timeoutMs: 180_000 });
  if (!dl.cached) await sleep(300);
  let parsed: Record<string, LiteLlmEntry>;
  try {
    parsed = JSON.parse(fs.readFileSync(local, "utf8")) as Record<string, LiteLlmEntry>;
  } catch (err) {
    console.warn(`[litellm] ${s.date.slice(0, 10)} ${s.sha.slice(0, 8)}: invalid JSON upstream (${(err as Error).message.slice(0, 60)}), skipped`);
    return null;
  }
  const prices = chatPrices(parsed);
  console.log(`[litellm] ${s.date.slice(0, 10)} ${s.sha.slice(0, 8)} ${fmtBytes(dl.bytes)}${dl.cached ? " (cached)" : ""}: ${prices.size} chat prices`);
  return prices;
}

async function main() {
  const flags = parseFlags(process.argv.slice(2));
  const months = flagNumber(flags, "months", 18);
  const stepDays = flagNumber(flags, "step-days", 7);
  const maxSamples = flagNumber(flags, "max-samples", 400);
  const dryRun = flags.has("dry-run");

  const since = new Date();
  since.setUTCMonth(since.getUTCMonth() - months);
  const sinceIso = since.toISOString();
  console.log(`[litellm] window ${sinceIso.slice(0, 10)} .. today, one sample per ${stepDays} day(s), max ${maxSamples} samples${dryRun ? " (dry run)" : ""}`);

  const remaining = await rateLimitRemaining();
  // Leave a few requests for whatever else runs this hour.
  const maxPages = remaining === null ? 40 : Math.max(1, Math.min(200, remaining - 5));
  const commits = await listCommits(sinceIso, maxPages);
  if (!commits.length) throw new Error("no commits listed (GitHub API quota exhausted?)");
  const oldest = commits.at(-1)!.commit.committer?.date ?? "?";
  console.log(`[litellm] ${commits.length} commits touch ${FILE} since ${oldest.slice(0, 10)}`);

  const samples = sampleCommits(commits, stepDays, maxSamples);
  console.log(`[litellm] ${samples.length} sampled commits (${samples[0]?.date.slice(0, 10)} .. ${samples.at(-1)?.date.slice(0, 10)})`);

  const FIELDS: Array<["inputPerM" | "outputPerM"]> = [["inputPerM"], ["outputPerM"]];
  const fresh: PriceChangeRow[] = [];
  let prev: Map<string, PricePoint> | null = null;
  let compared = 0;
  for (const s of samples) {
    const cur = await loadSample(s);
    if (!cur) continue;
    if (prev) {
      compared++;
      for (const [key, p] of cur) {
        const old = prev.get(key);
        if (!old) continue;
        for (const [f] of FIELDS) {
          if (old[f] !== p[f] && !(old[f] === null && p[f] === null)) {
            fresh.push({
              modelId: p.modelId,
              source: "litellm",
              provider: p.provider,
              upstreamId: key,
              field: f,
              before: old[f],
              after: p[f],
              detectedAt: s.date,
              sourceUrl: `https://github.com/${REPO}/commit/${s.sha}`,
            });
          }
        }
      }
    }
    prev = cur;
  }

  const existing = readJson<PriceChangeRow[]>(CHANGES_FILE, []);
  const rowKey = (r: PriceChangeRow) => `${r.modelId}|${r.source}|${r.provider}|${r.upstreamId}|${r.field}|${r.detectedAt}`;
  const seen = new Set(existing.map(rowKey));
  const added = fresh.filter((r) => {
    const k = rowKey(r);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const merged = [...existing, ...added].sort((a, b) => a.detectedAt.localeCompare(b.detectedAt));

  console.log(`[litellm] ${compared} consecutive diffs produced ${fresh.length} changes; ${added.length} new, ${existing.length} already present -> ${merged.length} rows total`);
  if (merged.length > 20_000) console.warn(`[litellm] note: merge.ts keeps only the last 20,000 rows of price_changes.json; the oldest backfilled rows will roll off on the next ingest.`);
  if (dryRun) {
    for (const r of added.slice(0, 20)) console.log(`  ${r.detectedAt.slice(0, 10)} ${r.modelId} ${r.field} ${r.before} -> ${r.after}`);
    return;
  }
  writeJson(CHANGES_FILE, merged);
  console.log(`[litellm] wrote ${path.relative(process.cwd(), CHANGES_FILE)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
