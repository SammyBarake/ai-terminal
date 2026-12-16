import { setTimeout as sleep } from "node:timers/promises";
import { sha256 } from "./io.ts";

/**
 * Polite HTTP client for the ingest jobs.
 *
 *  - Descriptive User-Agent (SEC EDGAR and Wikimedia require one with contact info).
 *  - Conditional GET (If-None-Match / If-Modified-Since) so unchanged sources cost nothing.
 *  - Per-host minimum interval so we never exceed a publisher's documented rate.
 *  - Timeout, body size cap, exponential backoff with jitter on 429/5xx/network errors.
 */

const CONTACT = process.env.INGEST_CONTACT?.trim();
export const USER_AGENT =
  process.env.INGEST_USER_AGENT?.trim() ||
  `ai-terminal/0.1 (personal non-commercial research dashboard${CONTACT ? `; ${CONTACT}` : ""})`;

if (!CONTACT && !process.env.INGEST_USER_AGENT) {
  console.warn(
    "[http] INGEST_CONTACT is not set. SEC EDGAR and Wikimedia require a User-Agent with contact details; set it in .env or the workflow secrets.",
  );
}

/** Minimum milliseconds between requests to the same host. */
const HOST_MIN_INTERVAL_MS: Record<string, number> = {
  "data.sec.gov": 150, // SEC fair access: max 10 req/s
  "www.sec.gov": 150,
  "efts.sec.gov": 150,
  "query.wikidata.org": 1000,
  "www.wikidata.org": 500,
  "nominatim.openstreetmap.org": 1100, // Nominatim policy: max 1 req/s
  "export.arxiv.org": 3000, // arXiv API ToU: 1 request per 3 s
  "rss.arxiv.org": 3000,
  "datasets-server.huggingface.co": 300,
  "huggingface.co": 300,
  "api.github.com": 1000,
  "openrouter.ai": 500,
  "hnrss.org": 1000,
  "prices.azure.com": 300,
  "pricing.us-east-1.amazonaws.com": 300,
};

const hostChains = new Map<string, Promise<void>>();
const hostLastHit = new Map<string, number>();

async function throttle(url: string): Promise<void> {
  const host = new URL(url).host;
  const min = HOST_MIN_INTERVAL_MS[host] ?? 0;
  if (min === 0) return;
  const prev = hostChains.get(host) ?? Promise.resolve();
  let release!: () => void;
  const mine = new Promise<void>((r) => (release = r));
  hostChains.set(
    host,
    prev.then(() => mine),
  );
  await prev;
  const wait = (hostLastHit.get(host) ?? 0) + min - Date.now();
  if (wait > 0) await sleep(wait);
  hostLastHit.set(host, Date.now());
  release();
}

export interface ConditionalHeaders {
  etag?: string;
  lastModified?: string;
}

export interface HttpOptions {
  accept?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  /** Default 32 MiB; LiteLLM is ~5.7 MB, models.dev ~7 MB, SEC companyfacts up to ~20 MB. */
  maxBytes?: number;
  conditional?: ConditionalHeaders;
  retries?: number;
}

export interface HttpResult {
  url: string;
  finalUrl: string;
  redirected: boolean;
  status: number;
  ok: boolean;
  notModified: boolean;
  body: Buffer;
  bytes: number;
  hash: string;
  etag?: string;
  lastModified?: string;
  contentType?: string;
  text(): string;
  json<T = unknown>(): T;
}

export class HttpError extends Error {
  status?: number;
  url: string;
  constructor(message: string, url: string, status?: number) {
    super(message);
    this.name = "HttpError";
    this.url = url;
    this.status = status;
  }
}

function backoffMs(attempt: number, retryAfter: string | null): number {
  if (retryAfter) {
    const secs = Number(retryAfter);
    if (Number.isFinite(secs)) return Math.min(secs * 1000, 60_000);
    const when = Date.parse(retryAfter);
    if (!Number.isNaN(when)) return Math.max(0, Math.min(when - Date.now(), 60_000));
  }
  const base = 1000 * 2 ** attempt;
  return base + Math.floor(Math.random() * 500);
}

export async function httpGet(url: string, opts: HttpOptions = {}): Promise<HttpResult> {
  const retries = opts.retries ?? 3;
  const timeoutMs = opts.timeoutMs ?? 20_000;
  const maxBytes = opts.maxBytes ?? 32 * 1024 * 1024;

  const headers: Record<string, string> = {
    "User-Agent": USER_AGENT,
    Accept: opts.accept ?? "application/json, application/xml, text/xml, application/rss+xml, application/atom+xml, text/*;q=0.9, */*;q=0.8",
    "Accept-Encoding": "gzip, deflate, br",
    ...opts.headers,
  };
  if (opts.conditional?.etag) headers["If-None-Match"] = opts.conditional.etag;
  if (opts.conditional?.lastModified) headers["If-Modified-Since"] = opts.conditional.lastModified;

  let lastErr: unknown = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    await throttle(url);
    try {
      const res = await fetch(url, {
        headers,
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (res.status === 429 || res.status >= 500) {
        lastErr = new HttpError(`HTTP ${res.status} for ${url}`, url, res.status);
        if (attempt < retries) {
          await sleep(backoffMs(attempt, res.headers.get("retry-after")));
          continue;
        }
        throw lastErr;
      }

      const declared = Number(res.headers.get("content-length") ?? 0);
      if (declared > maxBytes) {
        throw new HttpError(`Body too large (${declared} bytes > ${maxBytes}) for ${url}`, url, res.status);
      }

      const body = res.status === 304 ? Buffer.alloc(0) : Buffer.from(await res.arrayBuffer());
      if (body.byteLength > maxBytes) {
        throw new HttpError(`Body too large (${body.byteLength} bytes > ${maxBytes}) for ${url}`, url, res.status);
      }

      const result: HttpResult = {
        url,
        finalUrl: res.url || url,
        redirected: res.redirected,
        status: res.status,
        ok: res.ok,
        notModified: res.status === 304,
        body,
        bytes: body.byteLength,
        hash: sha256(body),
        etag: res.headers.get("etag") ?? undefined,
        lastModified: res.headers.get("last-modified") ?? undefined,
        contentType: res.headers.get("content-type") ?? undefined,
        text: () => body.toString("utf8"),
        json: <T,>() => JSON.parse(body.toString("utf8")) as T,
      };

      if (!res.ok && res.status !== 304) {
        throw new HttpError(`HTTP ${res.status} for ${url}`, url, res.status);
      }
      return result;
    } catch (err) {
      if (err instanceof HttpError && err.status && err.status < 500 && err.status !== 429) throw err;
      lastErr = err;
      if (attempt < retries) {
        await sleep(backoffMs(attempt, null));
        continue;
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new HttpError(String(lastErr), url);
}
