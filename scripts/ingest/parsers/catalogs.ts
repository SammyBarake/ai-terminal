import { classifyKind, splitModelId } from "../aliases.ts";
import { perTokenToPerMillion, toNumber, unixToIsoDate } from "../io.ts";
import { ModelRecord, PriceRecord } from "../normalize/schemas.ts";
import type { Parser } from "../types.ts";

/**
 * Model/price catalogue parsers. Each emits data/catalogs/<source>.json with
 * `{ source, fetchedAt, sourceUrl, models: ModelRecord[], prices: PriceRecord[] }`.
 * The merge step combines them into data/models.json and data/prices.json.
 */

interface CatalogFile {
  source: string;
  fetchedAt: string;
  sourceUrl: string;
  models: ModelRecord[];
  prices: PriceRecord[];
}

/** Accepts YYYY-MM-DD, YYYY-MM (-> first of month) or YYYY (-> Jan 1); anything else -> null. */
export function normDate(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  if (/^\d{4}-\d{2}$/.test(s)) return `${s}-01`;
  if (/^\d{4}$/.test(s)) return `${s}-01-01`;
  return null;
}

export function finish(source: string, fetchedAt: string, sourceUrl: string, models: unknown[], prices: unknown[]) {
  const okModels: ModelRecord[] = [];
  const okPrices: PriceRecord[] = [];
  let bad = 0;
  for (const m of models) {
    const r = ModelRecord.safeParse(m);
    if (r.success) okModels.push(r.data);
    else bad++;
  }
  for (const p of prices) {
    const r = PriceRecord.safeParse(p);
    if (r.success) okPrices.push(r.data);
    else bad++;
  }
  const file: CatalogFile = { source, fetchedAt, sourceUrl, models: okModels, prices: okPrices };
  return {
    summary: `${okModels.length} models, ${okPrices.length} prices${bad ? `, ${bad} rejected by schema` : ""}`,
    outputs: [{ file: `catalogs/${source}.json`, data: file }],
  };
}

// ---------------------------------------------------------------------------
// models.dev  https://models.dev/api.json  (MIT)
// ---------------------------------------------------------------------------
interface ModelsDevModel {
  id: string;
  name: string;
  family?: string;
  reasoning?: boolean;
  tool_call?: boolean;
  knowledge?: string;
  release_date?: string;
  last_updated?: string;
  modalities?: { input?: string[]; output?: string[] };
  open_weights?: boolean;
  limit?: { context?: number; output?: number };
  cost?: { input?: number; output?: number; cache_read?: number; cache_write?: number };
}
interface ModelsDevProvider {
  id: string;
  name: string;
  models: Record<string, ModelsDevModel>;
}

export const modelsDev: Parser = async ({ source, primary, fetchedAt }) => {
  const data = primary!.json<Record<string, ModelsDevProvider>>();
  const models: unknown[] = [];
  const prices: unknown[] = [];
  for (const [pid, provider] of Object.entries(data)) {
    for (const [mid, m] of Object.entries(provider.models ?? {})) {
      const { creator, slug } = splitModelId(mid, pid);
      const id = `${creator}/${slug}`;
      models.push({
        id,
        creator,
        slug,
        name: m.name ?? mid,
        kind: classifyKind(null, slug),
        hostedBy: [pid],
        releaseDate: normDate(m.release_date),
        knowledgeCutoff: normDate(m.knowledge),
        contextWindow: m.limit?.context ?? null,
        maxOutput: m.limit?.output ?? null,
        inputModalities: m.modalities?.input ?? [],
        outputModalities: m.modalities?.output ?? [],
        openWeights: m.open_weights ?? null,
        reasoning: m.reasoning ?? null,
        toolCall: m.tool_call ?? null,
        sourceUrl: source.url,
      });
      if (m.cost && (m.cost.input !== undefined || m.cost.output !== undefined)) {
        prices.push({
          modelId: id,
          source: source.id,
          provider: pid,
          upstreamId: `${pid}/${mid}`,
          inputPerM: toNumber(m.cost.input),
          outputPerM: toNumber(m.cost.output),
          cacheReadPerM: toNumber(m.cost.cache_read),
          cacheWritePerM: toNumber(m.cost.cache_write),
          rawUnit: "USD per 1M tokens",
          sourceUrl: source.url,
        });
      }
    }
  }
  return finish(source.id, fetchedAt, source.url, models, prices);
};

// ---------------------------------------------------------------------------
// LiteLLM  model_prices_and_context_window.json  (MIT)
// ---------------------------------------------------------------------------
interface LiteLlmEntry {
  litellm_provider?: string;
  mode?: string;
  max_input_tokens?: number;
  max_output_tokens?: number;
  max_tokens?: number;
  input_cost_per_token?: number;
  output_cost_per_token?: number;
  cache_read_input_token_cost?: number;
  cache_creation_input_token_cost?: number;
  deprecation_date?: string;
  successor_model?: string;
  supports_function_calling?: boolean;
  supports_reasoning?: boolean;
  supports_vision?: boolean;
  supports_audio_input?: boolean;
  supports_pdf_input?: boolean;
  source?: string;
}

export const litellm: Parser = async ({ source, primary, fetchedAt }) => {
  const data = primary!.json<Record<string, LiteLlmEntry>>();
  const models: unknown[] = [];
  const prices: unknown[] = [];
  for (const [key, e] of Object.entries(data)) {
    if (key === "sample_spec" || !e || typeof e !== "object") continue;
    const provider = (e.litellm_provider ?? "unknown").toLowerCase();
    const { creator, slug } = splitModelId(key, provider);
    const id = `${creator}/${slug}`;
    const inputMods = ["text"];
    if (e.supports_vision) inputMods.push("image");
    if (e.supports_audio_input) inputMods.push("audio");
    if (e.supports_pdf_input) inputMods.push("pdf");
    models.push({
      id,
      creator,
      slug,
      name: slug,
      kind: classifyKind(e.mode, slug),
      hostedBy: [provider],
      contextWindow: e.max_input_tokens ?? e.max_tokens ?? null,
      maxOutput: e.max_output_tokens ?? null,
      inputModalities: inputMods,
      outputModalities: ["text"],
      reasoning: e.supports_reasoning ?? null,
      toolCall: e.supports_function_calling ?? null,
      deprecationDate: normDate(e.deprecation_date),
      successor: e.successor_model ?? null,
      sourceUrl: e.source ?? source.url,
    });
    if (e.input_cost_per_token !== undefined || e.output_cost_per_token !== undefined) {
      prices.push({
        modelId: id,
        source: source.id,
        provider,
        upstreamId: key,
        inputPerM: perTokenToPerMillion(e.input_cost_per_token),
        outputPerM: perTokenToPerMillion(e.output_cost_per_token),
        cacheReadPerM: perTokenToPerMillion(e.cache_read_input_token_cost),
        cacheWritePerM: perTokenToPerMillion(e.cache_creation_input_token_cost),
        rawUnit: "USD per token",
        sourceUrl: source.url,
      });
    }
  }
  return finish(source.id, fetchedAt, source.url, models, prices);
};

// ---------------------------------------------------------------------------
// OpenRouter  https://openrouter.ai/api/v1/models
// ---------------------------------------------------------------------------
interface OpenRouterModel {
  id: string;
  canonical_slug?: string;
  name: string;
  created?: number;
  context_length?: number;
  is_open_weight?: boolean;
  knowledge_cutoff?: string | null;
  expiration_date?: string | null;
  architecture?: { input_modalities?: string[]; output_modalities?: string[] };
  pricing?: Record<string, string>;
  top_provider?: { context_length?: number; max_completion_tokens?: number | null };
  supported_parameters?: string[];
}

export const openrouter: Parser = async ({ source, primary, fetchedAt }) => {
  const data = primary!.json<{ data: OpenRouterModel[] }>().data;
  const models: unknown[] = [];
  const prices: unknown[] = [];
  for (const m of data) {
    const { creator, slug } = splitModelId(m.id, m.id.split("/")[0] ?? "unknown");
    const id = `${creator}/${slug}`;
    const outMods = m.architecture?.output_modalities ?? [];
    models.push({
      id,
      creator,
      slug,
      name: m.name,
      kind: classifyKind(outMods.includes("image") ? "image" : outMods.includes("audio") ? "audio" : "chat", slug),
      hostedBy: ["openrouter"],
      releaseDate: unixToIsoDate(m.created),
      knowledgeCutoff: normDate(m.knowledge_cutoff),
      contextWindow: m.context_length ?? m.top_provider?.context_length ?? null,
      maxOutput: m.top_provider?.max_completion_tokens ?? null,
      inputModalities: m.architecture?.input_modalities ?? [],
      outputModalities: outMods,
      openWeights: m.is_open_weight ?? null,
      toolCall: m.supported_parameters?.includes("tools") ?? null,
      reasoning: m.supported_parameters?.includes("reasoning") ?? null,
      deprecationDate: normDate(m.expiration_date),
      sourceUrl: `https://openrouter.ai/${m.id}`,
    });
    if (m.pricing) {
      prices.push({
        modelId: id,
        source: source.id,
        provider: "openrouter",
        upstreamId: m.id,
        inputPerM: perTokenToPerMillion(m.pricing.prompt),
        outputPerM: perTokenToPerMillion(m.pricing.completion),
        cacheReadPerM: perTokenToPerMillion(m.pricing.input_cache_read),
        cacheWritePerM: perTokenToPerMillion(m.pricing.input_cache_write),
        rawUnit: "USD per token (string)",
        sourceUrl: `https://openrouter.ai/${m.id}`,
      });
    }
  }
  return finish(source.id, fetchedAt, source.url, models, prices);
};

// ---------------------------------------------------------------------------
// Vercel AI Gateway  https://ai-gateway.vercel.sh/v1/models
// ---------------------------------------------------------------------------
interface VercelModel {
  id: string;
  name: string;
  owned_by?: string;
  released?: number;
  context_window?: number;
  max_tokens?: number;
  type?: string;
  knowledge?: string;
  modalities?: { input?: string[]; output?: string[] };
  reasoning_options?: unknown[];
  supported_parameters?: string[];
  pricing?: Record<string, string | undefined>;
}

export const vercelGateway: Parser = async ({ source, primary, fetchedAt }) => {
  const data = primary!.json<{ data: VercelModel[] }>().data;
  const models: unknown[] = [];
  const prices: unknown[] = [];
  for (const m of data) {
    const { creator, slug } = splitModelId(m.id, m.owned_by ?? m.id.split("/")[0] ?? "unknown");
    const id = `${creator}/${slug}`;
    models.push({
      id,
      creator,
      slug,
      name: m.name,
      kind: classifyKind(m.type, slug),
      hostedBy: ["vercel-ai-gateway"],
      releaseDate: unixToIsoDate(m.released),
      knowledgeCutoff: normDate(m.knowledge),
      contextWindow: m.context_window || null,
      maxOutput: m.max_tokens || null,
      inputModalities: m.modalities?.input ?? [],
      outputModalities: m.modalities?.output ?? [],
      reasoning: Array.isArray(m.reasoning_options) ? m.reasoning_options.length > 0 : null,
      toolCall: m.supported_parameters?.includes("tools") ?? null,
      sourceUrl: `https://vercel.com/ai-gateway/models/${slug}`,
    });
    if (m.pricing && (m.pricing.input !== undefined || m.pricing.output !== undefined)) {
      prices.push({
        modelId: id,
        source: source.id,
        provider: "vercel-ai-gateway",
        upstreamId: m.id,
        inputPerM: perTokenToPerMillion(m.pricing.input),
        outputPerM: perTokenToPerMillion(m.pricing.output),
        cacheReadPerM: perTokenToPerMillion(m.pricing.input_cache_read),
        cacheWritePerM: perTokenToPerMillion(m.pricing.input_cache_write),
        rawUnit: "USD per token (string)",
        sourceUrl: source.url,
      });
    }
  }
  return finish(source.id, fetchedAt, source.url, models, prices);
};
