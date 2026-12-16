import fs from "node:fs";
import path from "node:path";

/**
 * Build-time readers for the committed JSON under ./data. Every page is a
 * static Server Component, so these run once per `next build` (and on each
 * request in `next dev`). Never import this from a Client Component.
 */

const DATA = path.join(process.cwd(), "data");

function read<T>(rel: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA, rel), "utf8")) as T;
  } catch {
    return fallback;
  }
}

// ----------------------------------------------------------------- types
export interface ModelRow {
  id: string;
  creator: string;
  slug: string;
  name: string;
  kind: string | null;
  hostedBy: string[];
  releaseDate: string | null;
  knowledgeCutoff: string | null;
  contextWindow: number | null;
  maxOutput: number | null;
  inputModalities: string[];
  outputModalities: string[];
  openWeights: boolean | null;
  reasoning: boolean | null;
  toolCall: boolean | null;
  deprecationDate: string | null;
  successor: string | null;
  sourceUrl: string;
  sources: string[];
  provenance: Record<string, string>;
}

export interface PriceRow {
  modelId: string;
  source: string;
  provider: string;
  upstreamId: string;
  inputPerM: number | null;
  outputPerM: number | null;
  cacheReadPerM: number | null;
  cacheWritePerM: number | null;
  rawUnit: string;
  effectiveDate: string | null;
  sourceUrl: string;
}

export interface PriceChange {
  modelId: string;
  source: string;
  provider: string;
  field: string;
  before: number | null;
  after: number | null;
  detectedAt: string;
  sourceUrl: string;
}

export interface BenchmarkRow {
  benchmark: string;
  source: string;
  model: string;
  organization: string | null;
  score: number;
  scoreUnit: string;
  scoreDate: string | null;
  modelReleaseDate: string | null;
  licence: string;
  sourceUrl: string;
  extra?: Record<string, unknown>;
}

export interface NewsItem {
  id: string;
  title: string;
  link: string;
  publishedAt: string | null;
  summary: string | null;
  publisher: string;
  feedId: string;
  category: string;
  licence: string;
  fetchedAt: string;
}

export interface StatusPage {
  id: string;
  name: string;
  url: string;
  indicator: string | null;
  description: string | null;
  components: Array<{ name: string; status: string }>;
  incidents: Array<{ name: string; status: string; impact: string | null; createdAt: string | null; updatedAt: string | null; url: string | null }>;
  updatedAt: string | null;
  fetchedAt: string;
}

export interface SourceRow {
  id: string;
  name: string;
  category: string;
  cadence: string;
  kind: string;
  url: string;
  homepage?: string;
  docs?: string;
  licence: string;
  attribution?: string;
  attributionRequired: boolean;
  enabled: boolean;
  notes?: string;
  fetchedAt?: string;
  lastChangedAt?: string;
  lastStatus?: number;
  consecutiveFailures: number;
  staleSince?: string | null;
  lastError?: string | null;
  lastSummary?: string | null;
}

export interface CompanyProfile {
  id: string;
  cik: number;
  name: string;
  tickers: string[];
  exchanges: string[];
  sicDescription: string | null;
  fiscalYearEnd: string | null;
  stateOfIncorporation: string | null;
  website: string | null;
  investorWebsite: string | null;
  lei: string | null;
  businessAddress: Record<string, string | null> | null;
  filings: Array<{ form: string; filingDate: string; reportDate: string | null; accession: string; items: string | null; url: string }>;
  atomFeed: string;
  fetchedAt: string;
}

export interface FactValue {
  end: string;
  val: number;
  fy?: number;
  fp?: string;
  form?: string;
  filed?: string;
  frame?: string;
  start?: string;
}

export interface CompanyFacts {
  id: string;
  cik: number;
  name: string;
  fetchedAt: string;
  concepts: Record<string, { label: string | null; unit: string; values: FactValue[] }>;
}

export interface CompanySeed {
  id: string;
  name: string;
  kind: string;
  qid: string | null;
  cik: number | null;
  ticker: string | null;
  domain: string | null;
  notes: string | null;
}

export interface WikidataCompany {
  id: string;
  qid: string;
  label: string;
  inception: string | null;
  employees: number | null;
  website: string | null;
  headquarters: string[];
}

export interface PlanTier {
  id: string;
  name: string;
  priceUsdMonthly: number | null;
  limits: string | null;
  features: string[];
  verifiedAt: string | null;
}
export interface PlanVendor {
  id: string;
  name: string;
  sourceUrl: string;
  limitsUrl: string | null;
  tiers: PlanTier[];
}

export interface WatchEntry {
  id: string;
  vendor: string;
  url: string;
  mode: string;
  hash: string | null;
  lastmod: string | null;
  lastCheckedAt: string | null;
  lastChangedAt: string | null;
  status: string;
}

export interface IngestRun {
  at: string;
  cadence: string;
  ok: number;
  unchanged: number;
  failed: string[];
  news: { total: number; added: number } | null;
  merge: { models: number; prices: number; priceChanges: number } | null;
}

// --------------------------------------------------------------- readers
export function getModels(): { generatedAt: string | null; models: ModelRow[] } {
  const d = read<{ generatedAt: string; models: ModelRow[] }>("models.json", { generatedAt: "", models: [] });
  return { generatedAt: d.generatedAt || null, models: d.models };
}

export function getPrices(): { generatedAt: string | null; rows: PriceRow[] } {
  const d = read<{ generatedAt: string; rows: PriceRow[] }>("prices.json", { generatedAt: "", rows: [] });
  return { generatedAt: d.generatedAt || null, rows: d.rows };
}

export function getPriceChanges(): PriceChange[] {
  return read<PriceChange[]>("price_changes.json", []);
}

export function getBenchmark(file: "lmarena" | "swebench" | "aider" | "epoch"): { fetchedAt: string | null; rows: BenchmarkRow[]; publishDate?: string | null; benchmarks?: Record<string, number> } {
  const d = read<{ fetchedAt?: string; rows?: BenchmarkRow[]; publishDate?: string | null; benchmarks?: Record<string, number> }>(`benchmarks/${file}.json`, {});
  return { fetchedAt: d.fetchedAt ?? null, rows: d.rows ?? [], publishDate: d.publishDate ?? null, benchmarks: d.benchmarks };
}

export function getNews(): { generatedAt: string | null; items: NewsItem[] } {
  const d = read<{ generatedAt: string; items: NewsItem[] }>("news/items.json", { generatedAt: "", items: [] });
  return { generatedAt: d.generatedAt || null, items: d.items };
}

export function getStatus(): { generatedAt: string | null; pages: StatusPage[] } {
  const d = read<{ generatedAt: string; pages: StatusPage[] }>("status/latest.json", { generatedAt: "", pages: [] });
  return { generatedAt: d.generatedAt || null, pages: d.pages };
}

export function getSources(): { generatedAt: string | null; sources: SourceRow[] } {
  const d = read<{ generatedAt: string; sources: SourceRow[] }>("sources.json", { generatedAt: "", sources: [] });
  return { generatedAt: d.generatedAt || null, sources: d.sources };
}

export function getCompanySeeds(): CompanySeed[] {
  return read<CompanySeed[]>("companies.json", []);
}

export function getCompanyProfiles(): CompanyProfile[] {
  return read<{ profiles: CompanyProfile[] }>("companies/profiles.json", { profiles: [] }).profiles;
}

export function getWikidataCompanies(): WikidataCompany[] {
  return read<{ companies: WikidataCompany[] }>("companies/wikidata.json", { companies: [] }).companies;
}

export function getCompanyFacts(cik: number): CompanyFacts | null {
  return read<CompanyFacts | null>(`company_facts/${cik}.json`, null);
}

export function getPlans(): PlanVendor[] {
  return read<{ vendors: PlanVendor[] }>("plans.json", { vendors: [] }).vendors;
}

export function getPlanWatch(): WatchEntry[] {
  return read<{ entries: WatchEntry[] }>("plans_watch.json", { entries: [] }).entries;
}

export function getPlanChanges(): Array<{ id: string; vendor: string; url: string; mode: string; detectedAt: string }> {
  return read("plans_changes.json", []);
}

export function getIngestRuns(): IngestRun[] {
  return read<IngestRun[]>("ingest_runs.json", []);
}

export function getGeoSummary(): { generatedAt: string | null; features: number; counts: Record<string, number> } {
  return read("geo/summary.json", { generatedAt: null, features: 0, counts: {} });
}

export function hasTexture(): boolean {
  return fs.existsSync(path.join(process.cwd(), "public", "textures", "earth-night-4k.jpg"));
}

// --------------------------------------------------------------- helpers
export const MAJOR_CREATORS = ["openai", "anthropic", "google", "meta", "mistral", "xai", "deepseek", "alibaba", "amazon", "microsoft", "cohere", "moonshotai", "zhipu", "nvidia", "perplexity", "minimax"];

export function fmtInt(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("en-US").format(n);
}

export function fmtCompact(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function fmtUsd(n: number | null | undefined, digits = 2): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: Math.max(digits, n < 0.1 ? 4 : digits) })}`;
}

export function fmtUsdBig(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(0)}M`;
  return `${sign}$${abs.toLocaleString("en-US")}`;
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return iso.slice(0, 10);
}

export function timeAgo(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "never";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 60) return `${d}d ago`;
  return iso.slice(0, 10);
}
