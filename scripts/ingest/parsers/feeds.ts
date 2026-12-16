import { Readable } from "node:stream";
import FeedParser from "feedparser";
import { sha256, stripHtml } from "../io.ts";
import { NewsItem } from "../normalize/schemas.ts";
import type { Parser } from "../types.ts";

/** RSS/Atom -> NewsItem[] via feedparser (handles RSS 0.9x/1/2, Atom, odd content-types). */
export function parseFeedBuffer(buf: Buffer, url: string): Promise<{ meta: FeedParser.Meta | null; items: FeedParser.Item[] }> {
  return new Promise((resolve, reject) => {
    const fp = new FeedParser({ feedurl: url, addmeta: false });
    const items: FeedParser.Item[] = [];
    let meta: FeedParser.Meta | null = null;
    fp.on("error", reject);
    fp.on("meta", (m: FeedParser.Meta) => {
      meta = m;
    });
    fp.on("readable", function (this: FeedParser) {
      let item: FeedParser.Item | null;
      while ((item = this.read())) items.push(item);
    });
    fp.on("end", () => resolve({ meta, items }));
    Readable.from([buf]).pipe(fp);
  });
}

export const feed: Parser = async ({ source, primary, fetchedAt }) => {
  const { items } = await parseFeedBuffer(primary!.body, source.url);
  const maxItems = (source.params?.maxItems as number) ?? 100;
  const publisher = (source.params?.publisher as string) ?? source.name;
  const out: NewsItem[] = [];
  let rejected = 0;
  for (const it of items.slice(0, maxItems)) {
    const link = it.origlink || it.link || it.guid || "";
    if (!link || !it.title) {
      rejected++;
      continue;
    }
    const published = it.pubdate ?? it.date ?? null;
    const candidate = {
      id: sha256(`${source.id}|${it.guid || link}`).slice(0, 16),
      title: stripHtml(it.title, 300) ?? it.title,
      link,
      publishedAt: published ? new Date(published).toISOString() : null,
      summary: stripHtml(it.summary || it.description || null, 400),
      publisher,
      feedId: source.id,
      category: source.category,
      licence: source.licence,
      fetchedAt,
    };
    const parsed = NewsItem.safeParse(candidate);
    if (parsed.success) out.push(parsed.data);
    else rejected++;
  }
  return {
    summary: `${out.length} items${items.length > maxItems ? ` (capped from ${items.length})` : ""}${rejected ? `, ${rejected} rejected` : ""}`,
    news: out,
  };
};

// ---------------------------------------------------------------------------
// Hugging Face daily papers (undocumented JSON; metadata only)
// ---------------------------------------------------------------------------
interface HfPaper {
  paper?: { id?: string; title?: string; summary?: string; publishedAt?: string; upvotes?: number };
  publishedAt?: string;
  title?: string;
}

export const hfDailyPapers: Parser = async ({ source, primary, fetchedAt }) => {
  const list = primary!.json<HfPaper[]>();
  const out: NewsItem[] = [];
  for (const p of list) {
    const id = p.paper?.id;
    const title = p.paper?.title ?? p.title;
    if (!id || !title) continue;
    const candidate = {
      id: sha256(`${source.id}|${id}`).slice(0, 16),
      title: stripHtml(title, 300) ?? title,
      link: `https://huggingface.co/papers/${id}`,
      publishedAt: p.publishedAt ?? p.paper?.publishedAt ?? null,
      summary: stripHtml(p.paper?.summary ?? null, 400),
      publisher: "Hugging Face Daily Papers",
      feedId: source.id,
      category: source.category,
      licence: source.licence,
      fetchedAt,
    };
    const parsed = NewsItem.safeParse(candidate);
    if (parsed.success) out.push(parsed.data);
  }
  return { summary: `${out.length} papers`, news: out };
};
