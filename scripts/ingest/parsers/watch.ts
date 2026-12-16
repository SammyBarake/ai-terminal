import robotsParser from "robots-parser";
import { USER_AGENT } from "../http.ts";
import { dataPath, readJson, sha256, stripHtml } from "../io.ts";
import type { Parser } from "../types.ts";

/**
 * Change detection for consumer-plan pages (no vendor exposes an API).
 * Modes:
 *   jsonld-faq     hash the schema.org JSON-LD blocks on the page
 *   text-hash      hash the visible text of the page
 *   sitemap-lastmod read <lastmod> for the URL from a sitemap
 *   manual         never fetched; listed for the human checklist
 * Every HTML fetch is gated by robots.txt (RFC 9309) for our User-Agent.
 * When something changes, a row is appended to data/plans_changes.json so a
 * human can update data/plans.json.
 */
interface WatchEntry {
  id: string;
  vendor: string;
  url: string;
  mode: "jsonld-faq" | "text-hash" | "sitemap-lastmod" | "manual";
  sitemap?: string;
  notes?: string;
}
interface WatchState {
  id: string;
  vendor: string;
  url: string;
  mode: string;
  hash: string | null;
  lastmod: string | null;
  lastCheckedAt: string | null;
  lastChangedAt: string | null;
  status: string;
  finalUrl?: string | null;
}
interface ChangeRow {
  id: string;
  vendor: string;
  url: string;
  mode: string;
  detectedAt: string;
  before: string | null;
  after: string | null;
}

const robotsCache = new Map<string, ReturnType<typeof robotsParser> | null>();

export const planWatchlist: Parser = async ({ source, fetchedAt, get }) => {
  const list = readJson<WatchEntry[]>(dataPath("watchlist.json"), []);
  const prevFile = readJson<{ entries: WatchState[] }>(dataPath("plans_watch.json"), { entries: [] });
  const prev = new Map(prevFile.entries.map((e) => [e.id, e]));
  const changes = readJson<ChangeRow[]>(dataPath("plans_changes.json"), []);
  const entries: WatchState[] = [];
  let changed = 0;
  let blocked = 0;

  const allowed = async (url: string): Promise<boolean> => {
    const origin = new URL(url).origin;
    if (!robotsCache.has(origin)) {
      try {
        const res = await get(`${origin}/robots.txt`, { accept: "text/plain", retries: 1 });
        robotsCache.set(origin, robotsParser(`${origin}/robots.txt`, res.text()));
      } catch {
        robotsCache.set(origin, null); // no robots.txt reachable: treat as allowed
      }
    }
    const robots = robotsCache.get(origin);
    if (!robots) return true;
    return robots.isAllowed(url, USER_AGENT) !== false;
  };

  for (const w of list) {
    const old = prev.get(w.id);
    const state: WatchState = {
      id: w.id,
      vendor: w.vendor,
      url: w.url,
      mode: w.mode,
      hash: old?.hash ?? null,
      lastmod: old?.lastmod ?? null,
      lastCheckedAt: fetchedAt,
      lastChangedAt: old?.lastChangedAt ?? null,
      status: "ok",
      finalUrl: old?.finalUrl ?? null,
    };

    try {
      if (w.mode === "manual") {
        state.status = "manual";
        state.lastCheckedAt = old?.lastCheckedAt ?? null;
      } else if (w.mode === "sitemap-lastmod") {
        if (!w.sitemap) throw new Error("sitemap-lastmod needs a sitemap URL");
        const xml = (await get(w.sitemap, { accept: "application/xml, text/xml" })).text();
        const esc = w.url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const m = xml.match(new RegExp(`<loc>\\s*${esc}/?\\s*</loc>[\\s\\S]*?<lastmod>([^<]+)</lastmod>`));
        const lastmod = m?.[1]?.trim() ?? null;
        if (!lastmod) state.status = "url-not-in-sitemap";
        if (lastmod && lastmod !== state.lastmod) {
          if (state.lastmod !== null) {
            changes.push({ id: w.id, vendor: w.vendor, url: w.url, mode: w.mode, detectedAt: fetchedAt, before: state.lastmod, after: lastmod });
            changed++;
          }
          state.lastmod = lastmod;
          state.lastChangedAt = fetchedAt;
        }
      } else {
        if (!(await allowed(w.url))) {
          state.status = "blocked-by-robots";
          blocked++;
        } else {
          const res = await get(w.url, { accept: "text/html,application/xhtml+xml", maxBytes: 8 * 1024 * 1024 });
          const html = res.text();
          state.finalUrl = res.finalUrl;
          let material: string;
          if (w.mode === "jsonld-faq") {
            const blocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1].trim());
            material = blocks.length ? blocks.join("\n") : "";
            if (!blocks.length) state.status = "no-jsonld-found";
          } else {
            material = stripHtml(html, 2_000_000) ?? "";
          }
          const hash = sha256(material);
          if (hash !== state.hash) {
            if (state.hash !== null) {
              changes.push({ id: w.id, vendor: w.vendor, url: w.url, mode: w.mode, detectedAt: fetchedAt, before: state.hash, after: hash });
              changed++;
            }
            state.hash = hash;
            state.lastChangedAt = fetchedAt;
          }
          if (res.redirected && new URL(res.finalUrl).host !== new URL(w.url).host) state.status = "redirected-offsite";
        }
      }
    } catch (err) {
      state.status = `error: ${(err as Error).message}`;
    }
    entries.push(state);
  }

  return {
    summary: `${entries.length} watched pages, ${changed} changed, ${blocked} blocked by robots.txt`,
    outputs: [
      { file: "plans_watch.json", data: { source: source.id, fetchedAt, entries } },
      { file: "plans_changes.json", data: changes.slice(-2000) },
    ],
  };
};
