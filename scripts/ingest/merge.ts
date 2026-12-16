import fs from "node:fs";
import path from "node:path";
import { dataPath, nowIso, readJson, writeJson } from "./io.ts";
import type { ModelRecord, PriceRecord } from "./normalize/schemas.ts";

/**
 * Combine data/catalogs/*.json into:
 *   data/models.json        merged spec table with per-field provenance
 *   data/prices.json        every (model, source, provider) price row, USD per 1M tokens
 *   data/price_changes.json append-only diff log (the cheap "price history")
 */

/** Field precedence from the integration report. */
// The cloud price lists emit prices only (no models), so they never win a spec field.
const PRECEDENCE = ["models-dev", "vercel-ai-gateway", "openrouter", "litellm", "aws-pricelist", "azure-retail"];

interface CatalogFile {
  source: string;
  fetchedAt: string;
  models: ModelRecord[];
  prices: PriceRecord[];
}

export interface MergedModel extends ModelRecord {
  sources: string[];
  provenance: Record<string, string>;
}

const MERGE_FIELDS: Array<keyof ModelRecord> = [
  "name",
  "kind",
  "releaseDate",
  "knowledgeCutoff",
  "contextWindow",
  "maxOutput",
  "openWeights",
  "reasoning",
  "toolCall",
  "deprecationDate",
  "successor",
];

function isEmpty(v: unknown): boolean {
  return v === null || v === undefined || (Array.isArray(v) && v.length === 0);
}

export function mergeCatalogs(): { models: number; prices: number; priceChanges: number } {
  const dir = dataPath("catalogs");
  if (!fs.existsSync(dir)) return { models: 0, prices: 0, priceChanges: 0 };
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => readJson<CatalogFile | null>(path.join(dir, f), null))
    .filter((c): c is CatalogFile => !!c);

  files.sort((a, b) => {
    const ia = PRECEDENCE.indexOf(a.source);
    const ib = PRECEDENCE.indexOf(b.source);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  // ---- models
  const merged = new Map<string, MergedModel>();
  for (const cat of files) {
    // Within one catalogue prefer the creator's own listing over resellers' copies.
    const ordered = [...cat.models].sort((a, b) => Number(b.hostedBy.includes(b.creator)) - Number(a.hostedBy.includes(a.creator)));
    for (const m of ordered) {
      const cur = merged.get(m.id);
      if (!cur) {
        const prov: Record<string, string> = {};
        for (const f of MERGE_FIELDS) if (!isEmpty(m[f])) prov[f] = cat.source;
        if (m.inputModalities.length) prov.inputModalities = cat.source;
        merged.set(m.id, { ...m, hostedBy: [...m.hostedBy], sources: [cat.source], provenance: prov });
        continue;
      }
      if (!cur.sources.includes(cat.source)) cur.sources.push(cat.source);
      for (const h of m.hostedBy) if (!cur.hostedBy.includes(h)) cur.hostedBy.push(h);
      for (const f of MERGE_FIELDS) {
        if (isEmpty(cur[f]) && !isEmpty(m[f])) {
          (cur as unknown as Record<string, unknown>)[f] = m[f];
          cur.provenance[f] = cat.source;
        }
      }
      if (!cur.inputModalities.length && m.inputModalities.length) {
        cur.inputModalities = m.inputModalities;
        cur.outputModalities = m.outputModalities;
        cur.provenance.inputModalities = cat.source;
      }
    }
  }
  const models = [...merged.values()].sort((a, b) => a.id.localeCompare(b.id));
  writeJson(dataPath("models.json"), { generatedAt: nowIso(), count: models.length, precedence: PRECEDENCE, models });

  // ---- prices
  const rows: PriceRecord[] = files.flatMap((c) => c.prices);
  const prevRows = readJson<{ rows: PriceRecord[] }>(dataPath("prices.json"), { rows: [] }).rows;
  const key = (p: PriceRecord) => `${p.modelId}|${p.source}|${p.provider}|${p.upstreamId}`;
  const prevMap = new Map(prevRows.map((p) => [key(p), p]));
  const changes = readJson<unknown[]>(dataPath("price_changes.json"), []);
  const today = nowIso();
  let n = 0;
  const FIELDS: Array<keyof PriceRecord> = ["inputPerM", "outputPerM", "cacheReadPerM", "cacheWritePerM"];
  for (const p of rows) {
    const old = prevMap.get(key(p));
    if (!old) continue;
    for (const f of FIELDS) {
      if (old[f] !== p[f] && !(old[f] === null && p[f] === null)) {
        changes.push({ modelId: p.modelId, source: p.source, provider: p.provider, upstreamId: p.upstreamId, field: f, before: old[f], after: p[f], detectedAt: today, sourceUrl: p.sourceUrl });
        n++;
      }
    }
  }
  rows.sort((a, b) => key(a).localeCompare(key(b)));
  writeJson(dataPath("prices.json"), { generatedAt: today, count: rows.length, rows });
  writeJson(dataPath("price_changes.json"), changes.slice(-20000));
  return { models: models.length, prices: rows.length, priceChanges: n };
}
