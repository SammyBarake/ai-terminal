import { parse as parseCsv } from "csv-parse/sync";
import { unzipSync } from "fflate";
import YAML from "yaml";
import { toNumber, yyyymmddToIso } from "../io.ts";
import { BenchmarkScore } from "../normalize/schemas.ts";
import type { Parser } from "../types.ts";

function validate(rows: unknown[]): { rows: BenchmarkScore[]; rejected: number } {
  const out: BenchmarkScore[] = [];
  let rejected = 0;
  for (const r of rows) {
    const p = BenchmarkScore.safeParse(r);
    if (p.success) out.push(p.data);
    else rejected++;
  }
  return { rows: out, rejected };
}

// ---------------------------------------------------------------------------
// LMArena leaderboard dataset via Hugging Face datasets-server (CC BY 4.0)
// ---------------------------------------------------------------------------
interface RowsResponse {
  num_rows_total?: number;
  rows: Array<{ row: Record<string, unknown> }>;
}

export const lmarena: Parser = async ({ source, fetchedAt, get }) => {
  const dataset = (source.params?.dataset as string) ?? "lmarena-ai/leaderboard-dataset";
  const configs = (source.params?.configs as string[]) ?? ["text"];
  const split = (source.params?.split as string) ?? "latest";
  const maxRows = (source.params?.maxRows as number) ?? 2000;
  const pageSize = 100;
  const rows: unknown[] = [];
  let publishDate: string | null = null;

  for (const config of configs) {
    let offset = 0;
    let total = Infinity;
    while (offset < total && offset < maxRows) {
      const url = `https://datasets-server.huggingface.co/rows?dataset=${encodeURIComponent(dataset)}&config=${encodeURIComponent(config)}&split=${split}&offset=${offset}&length=${pageSize}`;
      const res = await get(url, { accept: "application/json" });
      const page = res.json<RowsResponse>();
      total = page.num_rows_total ?? page.rows.length;
      for (const { row } of page.rows) {
        const date = typeof row.leaderboard_publish_date === "string" ? row.leaderboard_publish_date : null;
        if (date && (!publishDate || date > publishDate)) publishDate = date;
        rows.push({
          benchmark: `lmarena:${config}/${row.category ?? "overall"}`,
          source: source.id,
          model: String(row.model_name ?? ""),
          organization: (row.organization as string) ?? null,
          score: toNumber(row.rating) ?? NaN,
          scoreUnit: "elo",
          scoreDate: date,
          licence: source.licence,
          sourceUrl: `https://huggingface.co/datasets/${dataset}`,
          extra: {
            rank: toNumber(row.rank),
            ratingLower: toNumber(row.rating_lower),
            ratingUpper: toNumber(row.rating_upper),
            votes: toNumber(row.vote_count),
            modelLicense: row.license ?? null,
          },
        });
      }
      if (page.rows.length < pageSize) break;
      offset += pageSize;
    }
  }

  const { rows: valid, rejected } = validate(rows.filter((r) => Number.isFinite((r as { score: number }).score)));
  return {
    summary: `${valid.length} arena rows across ${configs.length} config(s), publish date ${publishDate ?? "?"}${rejected ? `, ${rejected} rejected` : ""}`,
    outputs: [
      {
        file: "benchmarks/lmarena.json",
        // No daily history copy: the dataset's `full` split already holds every past leaderboard.
        data: { source: source.id, fetchedAt, publishDate, configs, rows: valid },
      },
    ],
  };
};

// ---------------------------------------------------------------------------
// SWE-bench leaderboards.json (CC BY-NC 4.0)
// ---------------------------------------------------------------------------
interface SweResult {
  name?: string;
  agent?: string;
  agent_org?: string;
  model_display?: string;
  model_org?: string;
  model_release_date?: number | string;
  resolved?: number;
  date?: string;
  checked?: boolean;
  cost?: number;
  instance_cost?: number;
  os_model?: boolean;
  os_system?: boolean;
}

export const swebench: Parser = async ({ source, primary, fetchedAt }) => {
  const data = primary!.json<{ leaderboards: Array<{ name: string; results: SweResult[] }> }>();
  const rows: unknown[] = [];
  for (const lb of data.leaderboards ?? []) {
    for (const r of lb.results ?? []) {
      rows.push({
        benchmark: `swe-bench:${lb.name}`,
        source: source.id,
        model: r.model_display ?? r.name ?? "unknown",
        organization: r.model_org ?? null,
        score: toNumber(r.resolved) ?? NaN,
        scoreUnit: "percent",
        scoreDate: r.date ?? null,
        modelReleaseDate: yyyymmddToIso(r.model_release_date) ?? (typeof r.model_release_date === "string" && /^\d{4}-/.test(r.model_release_date) ? r.model_release_date : null),
        licence: source.licence,
        sourceUrl: "https://www.swebench.com/",
        extra: {
          agent: r.agent ?? r.name ?? null,
          agentOrg: r.agent_org ?? null,
          checked: r.checked ?? null,
          totalCostUsd: toNumber(r.cost),
          perInstanceCostUsd: toNumber(r.instance_cost),
          openModel: r.os_model ?? null,
          openSystem: r.os_system ?? null,
        },
      });
    }
  }
  const { rows: valid, rejected } = validate(rows.filter((r) => Number.isFinite((r as { score: number }).score)));
  return {
    summary: `${valid.length} rows across ${data.leaderboards?.length ?? 0} leaderboards${rejected ? `, ${rejected} rejected` : ""}`,
    outputs: [{ file: "benchmarks/swebench.json", data: { source: source.id, fetchedAt, rows: valid } }],
  };
};

// ---------------------------------------------------------------------------
// Aider polyglot leaderboard YAML (Apache-2.0)
// ---------------------------------------------------------------------------
interface AiderRow {
  model?: string;
  pass_rate_2?: number;
  pass_rate_1?: number;
  date?: string;
  edit_format?: string;
  total_cost?: number;
  seconds_per_case?: number;
  percent_cases_well_formed?: number;
  command?: string;
}

export const aider: Parser = async ({ source, primary, fetchedAt }) => {
  const list = YAML.parse(primary!.text()) as AiderRow[];
  const rows: unknown[] = list.map((r) => ({
    benchmark: "aider:polyglot",
    source: source.id,
    model: r.model ?? "unknown",
    score: toNumber(r.pass_rate_2) ?? NaN,
    scoreUnit: "percent",
    scoreDate: r.date ? String(r.date).slice(0, 10) : null,
    licence: source.licence,
    sourceUrl: "https://aider.chat/docs/leaderboards/",
    extra: {
      passRate1: toNumber(r.pass_rate_1),
      editFormat: r.edit_format ?? null,
      totalCostUsd: toNumber(r.total_cost),
      secondsPerCase: toNumber(r.seconds_per_case),
      wellFormedPercent: toNumber(r.percent_cases_well_formed),
      command: r.command ?? null,
    },
  }));
  const { rows: valid, rejected } = validate(rows.filter((r) => Number.isFinite((r as { score: number }).score)));
  return {
    summary: `${valid.length} rows${rejected ? `, ${rejected} rejected` : ""}`,
    outputs: [{ file: "benchmarks/aider.json", data: { source: source.id, fetchedAt, rows: valid } }],
  };
};

// ---------------------------------------------------------------------------
// Epoch AI benchmark_data.zip (CC BY 4.0) - 30+ CSVs, generic column mapping
// ---------------------------------------------------------------------------
const MODEL_COLS = ["Model version", "Model", "model", "Model name"];
const SCORE_COLS = ["Best score (across scorers)", "mean_score", "Score", "score", "Best score"];
const DATE_COLS = ["Date of evaluation", "Started at", "Date", "date", "Evaluation date"];
const RELEASE_COLS = ["Release date", "release_date", "Model release date"];
const ORG_COLS = ["Organization", "organization", "Developer"];

function pick(row: Record<string, string>, cols: string[]): string | null {
  for (const c of cols) {
    const v = row[c];
    if (v !== undefined && v !== null && String(v).trim() !== "") return String(v).trim();
  }
  return null;
}

export const epochZip: Parser = async ({ source, primary, fetchedAt }) => {
  const files = unzipSync(new Uint8Array(primary!.body));
  const rows: unknown[] = [];
  const benchmarks: Record<string, number> = {};
  const decoder = new TextDecoder("utf-8");
  for (const [name, bytes] of Object.entries(files)) {
    if (!name.toLowerCase().endsWith(".csv") || bytes.length === 0) continue;
    const base = name.split("/").pop()!.replace(/\.csv$/i, "");
    let records: Record<string, string>[];
    try {
      records = parseCsv(decoder.decode(bytes), { columns: true, skip_empty_lines: true, relax_column_count: true, bom: true });
    } catch {
      continue;
    }
    let n = 0;
    for (const r of records) {
      const model = pick(r, MODEL_COLS);
      const score = toNumber(pick(r, SCORE_COLS));
      if (!model || score === null) continue;
      const scoreDate = pick(r, DATE_COLS);
      const release = pick(r, RELEASE_COLS);
      rows.push({
        benchmark: `epoch:${base}`,
        source: source.id,
        model,
        organization: pick(r, ORG_COLS),
        score,
        scoreUnit: score <= 1 && !/elo|rating/i.test(base) ? "fraction" : "other",
        scoreDate: scoreDate ? scoreDate.slice(0, 10) : null,
        modelReleaseDate: release ? release.slice(0, 10) : null,
        licence: source.licence,
        sourceUrl: "https://epoch.ai/benchmarks",
        extra: {
          stderr: toNumber(r["stderr"]),
          trainingComputeFlop: toNumber(r["Training compute (FLOP)"]),
          country: r["Country"] ?? null,
          externalSource: r["Source"] ?? null,
          externalSourceLink: r["Source link"] ?? null,
        },
      });
      n++;
    }
    benchmarks[base] = n;
  }
  const { rows: valid, rejected } = validate(rows);
  return {
    summary: `${valid.length} rows from ${Object.keys(benchmarks).length} CSVs${rejected ? `, ${rejected} rejected` : ""}`,
    outputs: [
      { file: "benchmarks/epoch.json", data: { source: source.id, fetchedAt, benchmarks, rows: valid } },
    ],
  };
};
