import { z } from "zod";

/**
 * Canonical record shapes. Every parser must emit data validated by one of
 * these so the dashboard can rely on a stable contract regardless of how
 * upstream JSON changes.
 */

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}/, "expected ISO date").nullable();

export const ModelRecord = z.object({
  /** canonical `creator/slug`, e.g. `anthropic/claude-opus-4-7` */
  id: z.string(),
  creator: z.string(),
  slug: z.string(),
  name: z.string(),
  /** chat | embedding | image | video | audio | rerank | other */
  kind: z.string().nullable().default(null),
  hostedBy: z.array(z.string()).default([]),
  releaseDate: isoDate.default(null),
  knowledgeCutoff: isoDate.default(null),
  contextWindow: z.number().nullable().default(null),
  maxOutput: z.number().nullable().default(null),
  inputModalities: z.array(z.string()).default([]),
  outputModalities: z.array(z.string()).default([]),
  openWeights: z.boolean().nullable().default(null),
  reasoning: z.boolean().nullable().default(null),
  toolCall: z.boolean().nullable().default(null),
  deprecationDate: isoDate.default(null),
  successor: z.string().nullable().default(null),
  sourceUrl: z.string(),
});
export type ModelRecord = z.infer<typeof ModelRecord>;

export const PriceRecord = z.object({
  modelId: z.string(),
  /** registry source id, e.g. `litellm` */
  source: z.string(),
  /** hosting provider the price applies to, e.g. `anthropic`, `amazon-bedrock`, `openrouter` */
  provider: z.string(),
  /** the catalogue's own key for this row, so regional/variant entries that share a canonical id stay distinct */
  upstreamId: z.string(),
  inputPerM: z.number().nullable().default(null),
  outputPerM: z.number().nullable().default(null),
  cacheReadPerM: z.number().nullable().default(null),
  cacheWritePerM: z.number().nullable().default(null),
  /** unit as published upstream, retained for audit */
  rawUnit: z.string(),
  effectiveDate: isoDate.default(null),
  sourceUrl: z.string(),
});
export type PriceRecord = z.infer<typeof PriceRecord>;

export const BenchmarkScore = z.object({
  /** `<source>:<suite>/<category>` e.g. `lmarena:text/overall`, `swe-bench:Verified` */
  benchmark: z.string(),
  source: z.string(),
  model: z.string(),
  organization: z.string().nullable().default(null),
  score: z.number(),
  /** elo | percent | fraction | seconds | other */
  scoreUnit: z.string(),
  scoreDate: isoDate.default(null),
  modelReleaseDate: isoDate.default(null),
  licence: z.string(),
  sourceUrl: z.string(),
  extra: z.record(z.string(), z.unknown()).optional(),
});
export type BenchmarkScore = z.infer<typeof BenchmarkScore>;

export const NewsItem = z.object({
  id: z.string(),
  title: z.string(),
  link: z.string(),
  publishedAt: z.string().nullable().default(null),
  summary: z.string().nullable().default(null),
  publisher: z.string(),
  feedId: z.string(),
  /** news | research | releases | status */
  category: z.string(),
  licence: z.string(),
  fetchedAt: z.string(),
});
export type NewsItem = z.infer<typeof NewsItem>;

export const StatusSnapshot = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  indicator: z.string().nullable().default(null),
  description: z.string().nullable().default(null),
  components: z.array(z.object({ name: z.string(), status: z.string() })),
  incidents: z.array(
    z.object({
      name: z.string(),
      status: z.string(),
      impact: z.string().nullable().default(null),
      createdAt: z.string().nullable().default(null),
      updatedAt: z.string().nullable().default(null),
      url: z.string().nullable().default(null),
    }),
  ),
  updatedAt: z.string().nullable().default(null),
  fetchedAt: z.string(),
});
export type StatusSnapshot = z.infer<typeof StatusSnapshot>;

/** Hand-maintained join table: data/companies.json */
export const Company = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(["lab", "public-company", "startup", "cloud"]),
  /** Wikidata QID, e.g. Q21708200. null = not yet verified. */
  qid: z.string().nullable().default(null),
  /** SEC CIK without leading zeros. Public companies only. */
  cik: z.number().nullable().default(null),
  ticker: z.string().nullable().default(null),
  lei: z.string().nullable().default(null),
  domain: z.string().nullable().default(null),
  notes: z.string().nullable().default(null),
});
export type Company = z.infer<typeof Company>;

export const GeoPointProps = z.object({
  id: z.string(),
  name: z.string(),
  /** lab | hq | datacenter | conference | event | cloud_region */
  kind: z.string(),
  operator: z.string().nullable().default(null),
  city: z.string().nullable().default(null),
  country: z.string().nullable().default(null),
  powerMw: z.number().nullable().default(null),
  h100e: z.number().nullable().default(null),
  start: z.string().nullable().default(null),
  end: z.string().nullable().default(null),
  url: z.string().nullable().default(null),
  source: z.string(),
  licence: z.string(),
  /** coordinates are a city/venue approximation rather than a surveyed point */
  approx: z.boolean().default(false),
});
export type GeoPointProps = z.infer<typeof GeoPointProps>;
