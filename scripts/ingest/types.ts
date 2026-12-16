import type { HttpOptions, HttpResult } from "./http.ts";
import type { NewsItem, StatusSnapshot } from "./normalize/schemas.ts";

export type Cadence = "frequent" | "daily" | "weekly";
export type Category =
  | "models"
  | "pricing"
  | "benchmarks"
  | "plans"
  | "companies"
  | "news"
  | "research"
  | "releases"
  | "status"
  | "geo";
export type SourceKind = "official" | "community" | "aggregator" | "government" | "press";

export interface SourceDef {
  id: string;
  name: string;
  category: Category;
  cadence: Cadence;
  kind: SourceKind;
  /** Primary URL fetched before the parser runs (unless fetchPrimary is false). */
  url: string;
  homepage?: string;
  docs?: string;
  /** Short licence / terms label shown in the UI and attribution page. */
  licence: string;
  /** Attribution line to display when attributionRequired. */
  attribution?: string;
  attributionRequired: boolean;
  parser: string;
  enabled?: boolean;
  fetchPrimary?: boolean;
  accept?: string;
  maxBytes?: number;
  /** Parser-specific knobs. */
  params?: Record<string, unknown>;
  notes?: string;
}

export interface ParseContext {
  source: SourceDef;
  /** Response for source.url, or null when fetchPrimary is false. */
  primary: HttpResult | null;
  fetchedAt: string;
  /** Throttled, retrying GET for parsers that need more than one request. */
  get: (url: string, opts?: HttpOptions) => Promise<HttpResult>;
  force: boolean;
}

export interface FileOutput {
  /** Path relative to data/, e.g. `catalogs/models-dev.json`. */
  file: string;
  data: unknown;
  /** Also write a dated copy under data/history/<historyKey ?? source.id>/. */
  history?: boolean;
  historyKey?: string;
}

export interface ParseOutput {
  summary: string;
  outputs?: FileOutput[];
  news?: NewsItem[];
  status?: StatusSnapshot;
}

export type Parser = (ctx: ParseContext) => Promise<ParseOutput>;

/** Written to data/sources.json for the dashboard. */
export interface SourceStatusRow {
  id: string;
  name: string;
  category: Category;
  cadence: Cadence;
  kind: SourceKind;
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
  finalUrl?: string;
}
