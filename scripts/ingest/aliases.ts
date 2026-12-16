/**
 * Model-name reconciliation. Each catalogue uses its own provider and slug
 * conventions (LiteLLM `gemini/gemini-2.5-pro`, Bedrock
 * `us.anthropic.claude-sonnet-4-5-20250929-v1:0`, OpenRouter `openai/gpt-4o`).
 * We map everything onto `creator/slug` so records from different sources
 * can be merged. This is deliberately conservative: when in doubt the slug is
 * kept verbatim and the hosting provider is recorded separately.
 */

/** Hosting-provider ids that are really a creator in disguise. */
const PROVIDER_TO_CREATOR: Record<string, string> = {
  gemini: "google",
  "google-vertex": "google",
  "google-vertex-anthropic": "anthropic",
  vertex_ai: "google",
  "vertex_ai-language-models": "google",
  "google-ai-studio": "google",
  googleai: "google",
  "amazon-bedrock": "amazon",
  bedrock: "amazon",
  bedrock_converse: "amazon",
  "x-ai": "xai",
  xai: "xai",
  "meta-llama": "meta",
  mistralai: "mistral",
  "mistral-ai": "mistral",
  moonshot: "moonshotai",
  "z-ai": "zhipu",
  zhipuai: "zhipu",
  "deepseek-ai": "deepseek",
  "qwen": "alibaba",
  "alibaba-cloud": "alibaba",
  "openai-compatible": "openai",
  "azure-openai": "openai",
  "azure_ai": "microsoft",
  "ai21 labs": "ai21",
  "stability ai": "stability",
};

/** Slug prefixes that identify the creator regardless of host. Order matters. */
const CREATOR_PATTERNS: Array<[RegExp, string]> = [
  [/^claude/, "anthropic"],
  [/^(gpt|o1|o3|o4|chatgpt|dall-e|whisper|tts|text-embedding|text-moderation|omni-moderation|davinci|babbage|codex|sora|computer-use)/, "openai"],
  [/^(gemini|gemma|imagen|veo|lyria|palm(?!yra)|bison|text-bison|chat-bison|textembedding|learnlm)/, "google"],
  [/^palmyra/, "writer"],
  [/^(llama|meta-llama|llama-guard|codellama)/, "meta"],
  [/^(mistral|mixtral|codestral|ministral|pixtral|magistral|devstral|voxtral|open-mistral|open-mixtral|open-codestral)/, "mistral"],
  [/^deepseek/, "deepseek"],
  [/^grok/, "xai"],
  [/^(qwen|qwq|qvq|wan)/, "alibaba"],
  [/^(command|embed-|rerank|c4ai|aya)/, "cohere"],
  [/^(nova|titan|amazon\.)/, "amazon"],
  [/^phi/, "microsoft"],
  [/^(kimi|moonshot)/, "moonshotai"],
  [/^glm/, "zhipu"],
  [/^(sonar|pplx|r1-1776)/, "perplexity"],
  [/^jamba/, "ai21"],
  [/^nemotron/, "nvidia"],
  [/^(stable-|sd3|sdxl)/, "stability"],
  [/^minimax/, "minimax"],
  [/^(hunyuan)/, "tencent"],
  [/^(ernie)/, "baidu"],
  [/^(step-)/, "stepfun"],
  [/^(yi-)/, "01-ai"],
  [/^(dbrx)/, "databricks"],
  [/^(solar)/, "upstage"],
];

const REGION_PREFIX = /^(us|eu|apac|global|jp|au|ca|us-gov)\./;

export function canonicalProvider(provider: string): string {
  const p = provider.toLowerCase().trim();
  return PROVIDER_TO_CREATOR[p] ?? p;
}

/**
 * Split a raw catalogue model id into { creator, slug }.
 * `fallbackCreator` is the hosting provider when the slug carries no hint.
 */
export function splitModelId(raw: string, fallbackCreator: string): { creator: string; slug: string } {
  let s = raw.trim().toLowerCase();
  s = s.replace(/^models\//, "");
  s = s.replace(REGION_PREFIX, "");

  // `creator/slug` form (OpenRouter, Vercel, LiteLLM with prefix)
  let creatorHint: string | null = null;
  const slash = s.indexOf("/");
  if (slash > 0) {
    creatorHint = s.slice(0, slash);
    s = s.slice(slash + 1);
    // LiteLLM nests, e.g. openrouter/openai/gpt-4o -> take the last two parts
    const again = s.lastIndexOf("/");
    if (again > 0) {
      creatorHint = s.slice(0, again).split("/").pop() ?? creatorHint;
      s = s.slice(again + 1);
    }
  }

  // Bedrock style `anthropic.claude-...-v1:0`. The prefix must be letters and
  // hyphens only, so version dots such as `gpt-5.1` or `qwen3.5` never match.
  const dot = s.match(/^([a-z]+(?:-[a-z]+)*)\.([a-z].+)$/);
  if (dot && dot[2].length > 3) {
    creatorHint = dot[1];
    s = dot[2];
  }

  for (const [re, creator] of CREATOR_PATTERNS) {
    if (re.test(s)) return { creator, slug: s };
  }
  const creator = canonicalProvider(creatorHint ?? fallbackCreator);
  return { creator, slug: s };
}

/**
 * Display names used by the cloud price catalogues (AWS Price List `model`,
 * Azure Retail Prices `skuName`) that do not slugify onto the id the model
 * catalogues use. Keys are lower-cased, whitespace-collapsed display names.
 */
const DISPLAY_NAME_ALIASES: Record<string, string> = {
  "claude instant": "claude-instant-v1",
  "claude 2": "claude-v2",
  "claude 2.1": "claude-v2:1",
  "claude 3 haiku": "claude-3-haiku",
  "claude 3 sonnet": "claude-3-sonnet",
  "claude 3 opus": "claude-3-opus",
  "claude 3.5 sonnet": "claude-3-5-sonnet",
  "claude 3.5 sonnet v2": "claude-3-5-sonnet-v2",
  "claude 3.5 haiku": "claude-3-5-haiku",
  "claude 3.7 sonnet": "claude-3-7-sonnet",
  "command r+": "command-r-plus",
  "command-light": "command-light",
  "jamba-instruct": "jamba-instruct",
  "llama2-13b": "llama-2-13b",
  "llama2-70b": "llama-2-70b",
  "gpt-35-turbo": "gpt-3.5-turbo",
  "gpt 3.5 turbo": "gpt-3.5-turbo",
};

/**
 * Turn a human-readable catalogue model name into a slug in the style the
 * model catalogues use: `Claude Sonnet 4.5` -> `claude-sonnet-4-5`,
 * `OpenAI GPT-5.4` -> `gpt-5.4`, `Llama 3.3 70B` -> `llama-3.3-70b`.
 * Claude ids use hyphenated versions (models.dev / Anthropic convention);
 * everything else keeps its dots.
 */
export function displayNameToSlug(name: string): string {
  let s = name.trim().toLowerCase().replace(/\s+/g, " ");
  // "OpenAI Daybreak Blue: GPT-6 Luna" -> "gpt-6 luna"
  const colon = s.lastIndexOf(":");
  if (colon >= 0) s = s.slice(colon + 1).trim();
  // Vendor prefixes that carry no information once the slug is matched by CREATOR_PATTERNS.
  s = s.replace(/^(openai|anthropic|amazon|ai21 labs|ai21|twelvelabs|writer|stability ai)\s+/, "");
  if (DISPLAY_NAME_ALIASES[s]) return DISPLAY_NAME_ALIASES[s];
  if (/^claude\b/.test(s)) {
    // "claude 3.5 sonnet" -> claude-3-5-sonnet ; "claude sonnet 4.5" -> claude-sonnet-4-5
    s = s.replace(/(\d)\.(\d)/g, "$1-$2");
  }
  return s
    .replace(/\+/g, "-plus")
    .replace(/[^a-z0-9.:]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function modelIdFor(raw: string, fallbackCreator: string): string {
  const { creator, slug } = splitModelId(raw, fallbackCreator);
  return `${creator}/${slug}`;
}

export function classifyKind(hint: string | null | undefined, slug: string): string {
  const h = (hint ?? "").toLowerCase();
  if (/embed/.test(h) || /embed/.test(slug)) return "embedding";
  if (/rerank/.test(h) || /rerank/.test(slug)) return "rerank";
  if (/image/.test(h) || /(dall-e|imagen|stable-diffusion|flux|sd3)/.test(slug)) return "image";
  if (/video/.test(h) || /(veo|sora|wan)/.test(slug)) return "video";
  if (/(audio|speech|tts|transcri)/.test(h) || /(whisper|tts|lyria|voxtral)/.test(slug)) return "audio";
  if (/moderation/.test(h) || /moderation/.test(slug)) return "moderation";
  if (/(chat|language|completion|responses)/.test(h) || h === "") return "chat";
  return "other";
}
