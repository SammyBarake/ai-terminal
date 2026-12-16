import fs from "node:fs";
import path from "node:path";
import { asyncBufferFromFile, parquetMetadataAsync, parquetReadObjects } from "hyparquet";
import { compressors } from "hyparquet-compressors";
import { httpGet } from "../ingest/http.ts";
import { dataPath, ensureDir, readJson, toNumber } from "../ingest/io.ts";
import { cacheDir, cachedDownload, flagString, fmtBytes, parseFlags } from "./common.ts";

/**
 * One-off backfill of LMArena leaderboard history.
 *
 *   npm run backfill:lmarena
 *   npm run backfill:lmarena -- --configs text,webdev --categories overall
 *   npm run backfill:lmarena -- --since 2025-01-01 --force
 *
 * The `full` split of lmarena-ai/leaderboard-dataset (CC BY 4.0) holds every
 * leaderboard ever published: ~1.3M rows for the `text` config alone, which is
 * ~13k calls through datasets-server `/rows` (anonymous limit ~500 per 5 min).
 * So instead we download the Parquet conversion that datasets-server lists at
 * /parquet (one ~67 MB file for text/full) and read it locally with hyparquet
 * (MIT), one row group at a time.
 *
 * Output: data/history/lmarena/<leaderboard_publish_date>.json, one file per
 * publish date, rows reduced to {model, organization, rating, rank, votes,
 * category} where category is `<config>/<category>` (e.g. `text/overall`),
 * matching the `lmarena:text/overall` benchmark ids in data/benchmarks. Only
 * the `overall` category is kept by default: the text config has 29
 * categories and ~11k rows per recent date, which would put each day near
 * 1 MB. Rows for configs not processed in this run are preserved.
 */

const DATASET = "lmarena-ai/leaderboard-dataset";
const SOURCE_URL = `https://huggingface.co/datasets/${DATASET}`;
const OUT_DIR = dataPath("history", "lmarena");

interface ParquetListing {
  parquet_files: Array<{ config: string; split: string; url: string; filename: string; size: number }>;
}

interface HistoryRow {
  model: string;
  organization: string | null;
  rating: number;
  rank: number | null;
  votes: number | null;
  category: string;
}

interface HistoryFile {
  source: "lmarena";
  date: string;
  licence: string;
  attribution: string;
  sourceUrl: string;
  generatedAt: string;
  rows: HistoryRow[];
}

/** Compact JSON: metadata pretty-printed, one row per line, so a day stays small and diffs stay readable. */
function writeHistoryFile(file: string, data: HistoryFile): number {
  const { rows, ...meta } = data;
  const head = JSON.stringify(meta, null, 2).replace(/\n}$/, ",\n  \"rows\": [\n");
  const body = rows.map((r) => "    " + JSON.stringify(r)).join(",\n");
  const text = `${head}${body}\n  ]\n}\n`;
  ensureDir(file);
  fs.writeFileSync(file, text, "utf8");
  return Buffer.byteLength(text);
}

function num(v: unknown): number | null {
  if (typeof v === "bigint") return Number(v);
  return toNumber(v);
}

async function main() {
  const flags = parseFlags(process.argv.slice(2));
  const configs = flagString(flags, "configs", "text,webdev").split(",").map((s) => s.trim()).filter(Boolean);
  const categories = new Set(flagString(flags, "categories", "overall").split(",").map((s) => s.trim()).filter(Boolean));
  const since = flagString(flags, "since", "0000-00-00");
  const force = flags.has("force");
  const keepAll = categories.has("all");

  console.log(`[lmarena] configs=${configs.join(",")} categories=${keepAll ? "all" : [...categories].join(",")} since=${since}${force ? " force" : ""}`);

  const listing = (await httpGet(`https://datasets-server.huggingface.co/parquet?dataset=${encodeURIComponent(DATASET)}`, { accept: "application/json" })).json<ParquetListing>();
  const files = listing.parquet_files.filter((f) => f.split === "full" && configs.includes(f.config));
  if (!files.length) throw new Error(`no full-split parquet files for configs ${configs.join(",")}`);

  // date -> config -> rows
  const byDate = new Map<string, Map<string, HistoryRow[]>>();
  let scanned = 0;
  let kept = 0;

  for (const f of files) {
    const local = path.join(cacheDir("lmarena"), `${f.config}-${f.split}-${f.filename}`);
    const dl = await cachedDownload(f.url, local);
    console.log(`[lmarena] ${f.config}/${f.split}/${f.filename} ${fmtBytes(dl.bytes)} ${dl.cached ? "(cached)" : "(downloaded)"}`);

    const buf = await asyncBufferFromFile(local);
    const metadata = await parquetMetadataAsync(buf);
    const columns = ["model_name", "organization", "rating", "rank", "vote_count", "category", "leaderboard_publish_date"];
    let rowStart = 0;
    for (const group of metadata.row_groups) {
      const n = Number(group.num_rows);
      const rows = await parquetReadObjects({ file: buf, metadata, columns, compressors, rowStart, rowEnd: rowStart + n });
      rowStart += n;
      for (const r of rows) {
        scanned++;
        const date = typeof r.leaderboard_publish_date === "string" ? r.leaderboard_publish_date.slice(0, 10) : null;
        const category = typeof r.category === "string" ? r.category : "overall";
        if (!date || date < since) continue;
        if (!keepAll && !categories.has(category)) continue;
        const rating = num(r.rating);
        if (rating === null) continue;
        const perConfig = byDate.get(date) ?? new Map<string, HistoryRow[]>();
        const list = perConfig.get(f.config) ?? [];
        list.push({
          model: String(r.model_name ?? ""),
          organization: typeof r.organization === "string" ? r.organization : null,
          rating: Math.round(rating * 100) / 100,
          rank: num(r.rank),
          votes: num(r.vote_count),
          category: `${f.config}/${category}`,
        });
        perConfig.set(f.config, list);
        byDate.set(date, perConfig);
        kept++;
      }
    }
    console.log(`[lmarena] ${f.config}: ${metadata.row_groups.length} row groups, ${Number(metadata.num_rows).toLocaleString()} rows`);
  }

  const dates = [...byDate.keys()].sort();
  let written = 0;
  let skipped = 0;
  let largest = { date: "", bytes: 0 };
  const generatedAt = new Date().toISOString();
  for (const date of dates) {
    const file = path.join(OUT_DIR, `${date}.json`);
    const perConfig = byDate.get(date)!;
    const fresh = [...perConfig.values()].flat();
    let rows = fresh;
    if (!force && fs.existsSync(file)) {
      const prev = readJson<HistoryFile | null>(file, null);
      if (prev?.rows) {
        // Keep rows from configs we did not process this run; replace the rest.
        const retained = prev.rows.filter((r) => !configs.includes(r.category.split("/")[0]));
        rows = [...retained, ...fresh];
        const same = prev.rows.length === rows.length && JSON.stringify(prev.rows) === JSON.stringify(rows);
        if (same) {
          skipped++;
          continue;
        }
      }
    }
    rows.sort((a, b) => a.category.localeCompare(b.category) || (a.rank ?? 1e9) - (b.rank ?? 1e9) || b.rating - a.rating);
    const bytes = writeHistoryFile(file, {
      source: "lmarena",
      date,
      licence: "CC BY 4.0",
      attribution: "Arena scores: LMArena leaderboard dataset (CC BY 4.0)",
      sourceUrl: SOURCE_URL,
      generatedAt,
      rows,
    });
    if (bytes > largest.bytes) largest = { date, bytes };
    written++;
  }

  console.log(`[lmarena] scanned ${scanned.toLocaleString()} rows, kept ${kept.toLocaleString()}; ${dates.length} publish dates (${dates[0]} .. ${dates.at(-1)})`);
  console.log(`[lmarena] wrote ${written} file(s), ${skipped} unchanged; largest ${largest.date} = ${fmtBytes(largest.bytes)}; out ${path.relative(process.cwd(), OUT_DIR)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
