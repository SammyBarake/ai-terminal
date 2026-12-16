import fs from "node:fs";
import path from "node:path";

/**
 * Build-time reader for data/history/lmarena/<date>.json, written by
 * `npm run backfill:lmarena`. Each file holds one published leaderboard with
 * rows reduced to {model, organization, rating, rank, votes, category}, where
 * category is `<config>/<category>` such as `text/overall`.
 */

const DIR = path.join(process.cwd(), "data", "history", "lmarena");

export interface ArenaHistoryRow {
  model: string;
  organization: string | null;
  rating: number;
  rank: number | null;
  votes: number | null;
  category: string;
}

export interface ArenaSnapshot {
  date: string;
  rows: ArenaHistoryRow[];
}

export function getArenaHistory(category = "text/overall"): ArenaSnapshot[] {
  let files: string[];
  try {
    files = fs.readdirSync(DIR).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
  } catch {
    return [];
  }
  const out: ArenaSnapshot[] = [];
  for (const f of files) {
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")) as { date?: string; rows?: ArenaHistoryRow[] };
      const rows = (parsed.rows ?? []).filter((r) => r.category === category && Number.isFinite(r.rating));
      if (rows.length) out.push({ date: parsed.date ?? f.slice(0, 10), rows });
    } catch {
      /* skip unreadable file */
    }
  }
  return out;
}

export interface ArenaSeries {
  model: string;
  organization: string | null;
  points: Array<{ date: string; rating: number }>;
}

/**
 * Upstream switched model names from slugs (`claude-opus-5-max`) to display
 * names (`Claude Opus 5 (Max)`) on 2026-10-15. Comparing on a key with case
 * and punctuation stripped joins the two eras of the same model.
 */
export function modelKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** One series per model name, in the order given, keeping only dates where the model was on the board. */
export function arenaSeries(snapshots: ArenaSnapshot[], models: string[]): ArenaSeries[] {
  return models.map((model) => {
    const key = modelKey(model);
    const points: ArenaSeries["points"] = [];
    let organization: string | null = null;
    for (const s of snapshots) {
      const row = s.rows.find((r) => modelKey(r.model) === key);
      if (!row) continue;
      organization ??= row.organization;
      points.push({ date: s.date, rating: row.rating });
    }
    return { model, organization, points };
  });
}
