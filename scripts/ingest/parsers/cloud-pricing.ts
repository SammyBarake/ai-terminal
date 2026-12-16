import { displayNameToSlug, splitModelId } from "../aliases.ts";
import { toNumber } from "../io.ts";
import type { Parser } from "../types.ts";
import { finish, normDate } from "./catalogs.ts";

/**
 * Official hyperscaler price catalogues. Both are keyless, dated (every rate
 * carries an effective date) and published for programmatic use, which makes
 * them the only first-party, machine-readable price history for the models
 * they host. They emit prices only; model specs keep coming from models.dev
 * and the other catalogues (see PRECEDENCE in merge.ts).
 *
 * A PriceRecord holds input, output and cache rates together, so each row
 * here combines several upstream SKUs/meters. `upstreamId` is the input-token
 * SKU (AWS) or `<region>:<meterId>` (Azure) of the group, unique per model and variant, and
 * `rawUnit` carries the published unit plus the variant label (scope,
 * context tier) for audit.
 */

type Dimension = "input" | "output" | "cacheRead" | "cacheWrite";

interface Group {
  model: string;
  creatorHint: string;
  variant: string;
  unit: string;
  rates: Partial<Record<Dimension, { usd: number; id: string; effectiveDate: string | null }>>;
}

function perMillion(usd: number, unit: string): number | null {
  const u = unit.toLowerCase().replace(/\s+/g, "");
  let factor: number | null = null;
  if (/^(1m|1mtokens|1mtoken|million)/.test(u)) factor = 1;
  else if (/^(1k|1ktokens|1000|thousand)/.test(u)) factor = 1000;
  else if (/^(1|1token|token)$/.test(u)) factor = 1_000_000;
  if (factor === null) return null;
  return Math.round(usd * factor * 1e6) / 1e6;
}

function emitGroups(groups: Map<string, Group>, source: string, provider: string, sourceUrl: string, rawUnitFor: (g: Group) => string): unknown[] {
  const prices: unknown[] = [];
  const seen = new Set<string>();
  for (const g of groups.values()) {
    const anchor = g.rates.input ?? g.rates.output;
    if (!anchor) continue; // cache-only or unrecognised groups are not useful rows
    const slug = displayNameToSlug(g.model);
    if (!slug) continue;
    const { creator, slug: canonical } = splitModelId(slug, g.creatorHint);
    const conv = (d: Dimension) => (g.rates[d] ? perMillion(g.rates[d]!.usd, g.unit) : null);
    const input = conv("input");
    const output = conv("output");
    if (input === null && output === null) continue;
    const cacheRead = conv("cacheRead");
    const cacheWrite = conv("cacheWrite");
    const rawUnit = rawUnitFor(g);
    // The same offer can be listed under two display names (AWS lists GPT-6 Luna
    // both plainly and as "Daybreak Blue: GPT-6 Luna"); keep one row per identical price set.
    const dupKey = `${creator}/${canonical}|${rawUnit}|${input}|${output}|${cacheRead}|${cacheWrite}`;
    if (seen.has(dupKey)) continue;
    seen.add(dupKey);
    prices.push({
      modelId: `${creator}/${canonical}`,
      source,
      provider,
      upstreamId: anchor.id,
      inputPerM: input,
      outputPerM: output,
      cacheReadPerM: cacheRead,
      cacheWritePerM: cacheWrite,
      rawUnit,
      effectiveDate: anchor.effectiveDate,
      sourceUrl,
    });
  }
  return prices;
}

// ---------------------------------------------------------------------------
// AWS Price List Bulk API: AmazonBedrockFoundationModels offer
// https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonBedrockFoundationModels/current/region_index.json
// ---------------------------------------------------------------------------
interface AwsRegionIndex {
  publicationDate?: string;
  regions: Record<string, { regionCode: string; currentVersionUrl: string }>;
}
interface AwsProduct {
  sku: string;
  attributes: Record<string, string | undefined>;
}
interface AwsOffer {
  version?: string;
  publicationDate?: string;
  products: Record<string, AwsProduct>;
  terms: {
    OnDemand?: Record<
      string,
      Record<
        string,
        {
          effectiveDate?: string;
          priceDimensions: Record<string, { unit: string; pricePerUnit: Record<string, string>; description?: string }>;
        }
      >
    >;
  };
}

const AWS_HOST = "https://pricing.us-east-1.amazonaws.com";

const AWS_DIMENSION: Record<string, Dimension> = {
  "input tokens": "input",
  "output tokens": "output",
  "prompt cache read input tokens": "cacheRead",
  "prompt cache write input tokens": "cacheWrite",
  "input tokens ultrafast": "input",
  "output tokens ultrafast": "output",
  "prompt cache read input tokens ultrafast": "cacheRead",
  "prompt cache write input tokens ultrafast": "cacheWrite",
};

/**
 * usagetype -> variant label. `USE1-MP:USE1_input_tokens_global_standard-Units`
 * and `USE1-MP:USE1_CacheWrite1hInputTokenCount_Global-Units` both describe
 * the global (cross-region) tier; the dimension words are stripped so that
 * the input, output and cache SKUs of one offer land in the same group.
 * Variants are normalised to `[long-context] <regional|global> <standard|ultrafast>`.
 * Cache-write TTL variants: the default write (5 min, or 30 min where that is
 * the only one) is the rate the PriceRecord carries; the 1h rate is dropped.
 */
function awsVariant(usagetype: string): { variant: string; drop: boolean } {
  let u = usagetype.replace(/^[A-Z0-9-]+:([A-Z0-9]+_)?/, "").replace(/-Units$/, "");
  u = u.replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase();
  const drop = /1h/.test(u);
  const longCtx = /long_ctx/.test(u);
  const global = /global/.test(u);
  const tier = /ultrafast/.test(u) ? "ultrafast" : "standard";
  return { variant: [longCtx ? "long-context" : "", global ? "global" : "regional", tier].filter(Boolean).join(" "), drop };
}

export const awsPricelist: Parser = async ({ source, primary, fetchedAt, get }) => {
  const params = (source.params ?? {}) as { regions?: string[]; features?: string[] };
  const regions = params.regions?.length ? params.regions : ["us-east-1"];
  const features = new Set((params.features?.length ? params.features : ["On-demand Inference"]).map((f) => f.toLowerCase()));

  const index = primary ? primary.json<AwsRegionIndex>() : (await get(`${AWS_HOST}/offers/v1.0/aws/AmazonBedrockFoundationModels/current/region_index.json`)).json<AwsRegionIndex>();
  const prices: unknown[] = [];
  let seen = 0;

  for (const region of regions) {
    const entry = index.regions?.[region];
    if (!entry) {
      console.warn(`[aws-pricelist] region ${region} not in region_index.json; skipped`);
      continue;
    }
    const offer = (await get(`${AWS_HOST}${entry.currentVersionUrl}`, { maxBytes: 64 * 1024 * 1024, timeoutMs: 60_000 })).json<AwsOffer>();
    const onDemand = offer.terms.OnDemand ?? {};
    const groups = new Map<string, Group>();

    for (const p of Object.values(offer.products)) {
      const a = p.attributes;
      if (!features.has((a.feature ?? "").toLowerCase())) continue;
      const dim = AWS_DIMENSION[(a.inferenceType ?? "").toLowerCase()];
      if (!dim || !a.model || !a.provider) continue;
      const terms = onDemand[p.sku];
      if (!terms) continue;
      const { variant, drop } = awsVariant(a.usagetype ?? "");
      if (drop) continue;
      for (const term of Object.values(terms)) {
        for (const d of Object.values(term.priceDimensions)) {
          const usd = toNumber(d.pricePerUnit?.USD);
          if (usd === null) continue;
          seen++;
          const key = `${a.provider}|${a.model}|${variant}|${d.unit}`;
          let g = groups.get(key);
          if (!g) {
            g = { model: a.model, creatorHint: a.provider, variant, unit: d.unit, rates: {} };
            groups.set(key, g);
          }
          // One SKU per dimension in practice; keep the first and warn on duplicates.
          if (!g.rates[dim]) g.rates[dim] = { usd, id: p.sku, effectiveDate: normDate(term.effectiveDate) };
        }
      }
    }
    const url = `${AWS_HOST}${entry.currentVersionUrl}`;
    prices.push(...emitGroups(groups, source.id, "amazon-bedrock", url, (g) => `${g.unit} (${region}, ${g.variant.replace(/_/g, " ")})`));
  }
  const out = finish(source.id, fetchedAt, source.url, [], prices);
  out.summary = `${out.summary}; ${seen} on-demand token rates in ${regions.join(",")}` + (index.publicationDate ? `; published ${index.publicationDate.slice(0, 10)}` : "");
  return out;
};

// ---------------------------------------------------------------------------
// Azure Retail Prices API: serviceName 'Foundry Models'
// https://prices.azure.com/api/retail/prices?api-version=2023-01-01-preview&$filter=serviceName eq 'Foundry Models'
// ---------------------------------------------------------------------------
interface AzureItem {
  currencyCode: string;
  retailPrice: number;
  unitPrice: number;
  armRegionName: string;
  effectiveStartDate: string;
  meterId: string;
  meterName: string;
  productName: string;
  skuName: string;
  serviceName: string;
  unitOfMeasure: string;
  type: string;
  isPrimaryMeterRegion?: boolean;
}
interface AzurePage {
  Items: AzureItem[];
  NextPageLink: string | null;
  Count: number;
}

/**
 * productName -> creator and the prefix to restore when the meter drops it
 * (Azure names GPT meters `5.4 mini Inp Gl`, Grok meters `4.7 Inp glbl`).
 */
const AZURE_PRODUCTS: Array<[RegExp, { creator: string; prefix?: string; prefixWhen?: RegExp }]> = [
  [/^azure openai oss/i, { creator: "openai", prefix: "gpt-oss-", prefixWhen: /^\d/ }],
  [/^azure openai reasoning/i, { creator: "openai" }],
  [/^azure openai/i, { creator: "openai", prefix: "gpt-", prefixWhen: /^\d/ }],
  [/^azure phi/i, { creator: "microsoft", prefix: "phi-", prefixWhen: /^\d/ }],
  [/^mai models/i, { creator: "microsoft", prefix: "mai-", prefixWhen: /^(?!mai)/ }],
  [/^microsoft decision/i, { creator: "microsoft", prefix: "microsoft-decision-", prefixWhen: /^\d/ }],
  [/^azure deepseek/i, { creator: "deepseek", prefix: "deepseek-", prefixWhen: /^(v\d|r\d)/ }],
  [/^azure grok/i, { creator: "xai", prefix: "grok-", prefixWhen: /^\d/ }],
  [/^azure kimi/i, { creator: "moonshotai", prefix: "kimi-", prefixWhen: /^(?!kimi)/ }],
  [/^azure llama/i, { creator: "meta", prefix: "llama-", prefixWhen: /^\d/ }],
  [/^azure mistral/i, { creator: "mistral", prefix: "mistral-", prefixWhen: /^(large|medium|small|mm)/ }],
  [/^cohere/i, { creator: "cohere" }],
  [/^azure fireworks/i, { creator: "fireworks" }],
  [/^azure baseten/i, { creator: "baseten" }],
];

/** Meters that are not plain pay-as-you-go text-token rates. */
const AZURE_SKIP = /\b(batch|ft|fine|finetuned|training|trng|train|sft|rft|sample|prefill|dev|grader|pp|flex|fl|img|image\d*|aud\d*|audio|rt|realtime|tts|transcribe|trscb|tcrb|embedding|embed|rerank|ocr|search|vision|video|sora|whisper|ultrafast|reserv|media)\b/i;

interface AzureSku {
  dim: Dimension | null;
  scope: string;
  ctx: string;
  base: string[];
  /** MMDD / MMDDYYYY snapshot markers (`gpt 4o 0513` vs `gpt 4o 1120`): kept out of the slug, kept in the group key. */
  snapshot: string;
}

/**
 * Split a cryptic skuName such as `5.4 mini cd Inp Dz` into its dimension
 * (cache read), scope (data zone), context tier and the remaining model words.
 */
function parseAzureSku(skuName: string): AzureSku {
  const toks = skuName
    .replace(/CdWr12h/gi, "cd wr")
    .replace(/Cd Wr 12hr?/gi, "cd wr")
    .replace(/(^|\s)Data ?Zone(\s|$)/gi, " dz ")
    .replace(/(^|\s)(v?\d[\d.]*)([A-Za-z]{2,})(?=\s|$)/gi, "$1$2 $3") // 56terra -> 56 terra, V4.1Flash -> V4.1 Flash
    .replace(/([A-Za-z])(\d{4,8})(?=\s|$)/g, "$1 $2") // Flash1017 -> Flash 1017, aud1217 -> aud 1217
    .split(/[\s\-]+/)
    .filter(Boolean);
  let dim: Dimension | null = null;
  let scope = "";
  let ctx = "";
  let cached = false;
  let write = false;
  const base: string[] = [];
  const snapshot: string[] = [];
  for (const raw of toks) {
    const t = raw.toLowerCase();
    if (/^(gl|glbl|global|glb)$/.test(t)) scope = "global";
    else if (/^(dz|dzone|datazone|zone)$/.test(t)) scope = "data zone";
    else if (/^(regnl|rgnl|regional|regn|reg)$/.test(t)) scope = "regional";
    else if (/^(shortco|shco|shortcontext)$/.test(t)) ctx = "";
    else if (/^(longco|loco|longcontext|long)$/.test(t)) ctx = "long context";
    else if (/^(cd|cached|cchd|ccchd|cache|cache[d]?inp)$/.test(t)) cached = true;
    else if (/^(wr|write)$/.test(t)) write = true;
    else if (/^(inp|in|input|inpt)$/.test(t)) dim = dim ?? "input";
    else if (/^(outp|opt|out|output)$/.test(t)) dim = dim ?? "output";
    else if (/^(std|standard|tokens?|tkn|model|l|us|eu|fw|az)$/.test(t)) continue; // tier/region noise and reseller tags
    else if (t === "ds") base.push("deepseek");
    else if (/^\d{4}$|^\d{8}$/.test(t)) snapshot.push(t); // MMDD / MMDDYYYY snapshot dates such as 0806, 1217, 05052026
    else base.push(t);
  }
  if (cached && write) dim = "cacheWrite";
  else if (cached) dim = dim === "output" ? null : "cacheRead";
  return { dim, scope: scope || "unspecified", ctx, base, snapshot: snapshot.join("-") };
}

function azureModelSlug(productName: string, base: string[]): { name: string; creator: string } {
  const spec = AZURE_PRODUCTS.find(([re]) => re.test(productName))?.[1] ?? { creator: "azure" };
  let words = [...base];
  // "61 sol" / "56 terra" -> "6.1 sol" / "5.6 terra" in the GPT product lines
  if (/^gpt-?$/.test(spec.prefix ?? "") && /^\d{2}$/.test(words[0] ?? "")) words = [`${words[0][0]}.${words[0][1]}`, ...words.slice(1)];
  let name = words.join(" ");
  if (spec.prefix && (!spec.prefixWhen || spec.prefixWhen.test(name))) name = `${spec.prefix}${name}`;
  return { name, creator: spec.creator };
}

export const azureRetail: Parser = async ({ source, fetchedAt, get }) => {
  const params = (source.params ?? {}) as { regions?: string[]; currency?: string; maxPages?: number };
  const regions = params.regions?.length ? params.regions : ["eastus2"];
  const currency = params.currency ?? "USD";
  const maxPages = params.maxPages ?? 50;
  const prices: unknown[] = [];
  let meters = 0;
  let pages = 0;
  let skipped = 0;

  for (const region of regions) {
    const first = `${source.url} and armRegionName eq '${region}'` + (currency !== "USD" ? `&currencyCode='${currency}'` : "");
    const items: AzureItem[] = [];
    let url: string | null = first;
    while (url && pages < maxPages) {
      const page: AzurePage = (await get(url, { accept: "application/json" })).json<AzurePage>();
      pages++;
      items.push(...page.Items);
      url = page.NextPageLink;
    }

    const groups = new Map<string, Group>();
    for (const it of items) {
      if (it.type !== "Consumption") continue;
      if (!/^1[KM]$/i.test(it.unitOfMeasure)) continue;
      if (!/tokens?$/i.test(it.meterName)) continue;
      if (AZURE_SKIP.test(it.skuName) || AZURE_SKIP.test(it.productName)) {
        skipped++;
        continue;
      }
      const sku = parseAzureSku(it.skuName);
      if (!sku.dim || !sku.base.length) {
        skipped++;
        continue;
      }
      meters++;
      const { name, creator } = azureModelSlug(it.productName, sku.base);
      const variant = [sku.scope, sku.ctx].filter(Boolean).join(", ");
      const key = `${it.productName}|${name}|${sku.snapshot}|${variant}|${it.unitOfMeasure}`;
      let g = groups.get(key);
      if (!g) {
        g = { model: name, creatorHint: creator, variant: sku.snapshot ? `${variant}, snapshot ${sku.snapshot}` : variant, unit: `${it.unitOfMeasure} tokens`, rates: {} };
        groups.set(key, g);
      }
      // A meterId can be shared by several regions (region-agnostic meters), so qualify it to keep the diff key unique.
      if (!g.rates[sku.dim]) g.rates[sku.dim] = { usd: it.retailPrice, id: `${region}:${it.meterId}`, effectiveDate: normDate(it.effectiveStartDate) };
    }
    const url2 = `${source.url} and armRegionName eq '${region}'`;
    prices.push(...emitGroups(groups, source.id, "azure", url2, (g) => `${g.unit} (${region}, ${g.variant})`));
  }
  const out = finish(source.id, fetchedAt, source.url, [], prices);
  out.summary = `${out.summary}; ${meters} token meters grouped, ${skipped} non-standard meters skipped, ${pages} pages, ${regions.join(",")}`;
  return out;
};
