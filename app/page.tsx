import Link from "next/link";
import { Badge, Empty, Ext, Panel, Stat, statusTone } from "@/components/ui";
import { fmtInt, getBenchmark, getGeoSummary, getIngestRuns, getModels, getNews, getPrices, getSources, getStatus, timeAgo } from "@/lib/data";

export default function OverviewPage() {
  const { models } = getModels();
  const { rows: prices } = getPrices();
  const { items: news } = getNews();
  const { pages: status } = getStatus();
  const { sources } = getSources();
  const arena = getBenchmark("lmarena");
  const geo = getGeoSummary();
  const runs = getIngestRuns();
  const lastRun = runs.at(-1);
  const stale = sources.filter((s) => s.enabled && (s.consecutiveFailures > 0 || s.staleSince));
  const top = arena.rows.filter((r) => r.benchmark === "lmarena:text/overall").sort((a, b) => b.score - a.score).slice(0, 8);
  const latest = news.filter((n) => n.category === "news").slice(0, 12);
  const releases = news.filter((n) => n.category === "releases").slice(0, 8);

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
        <Stat label="Models" value={fmtInt(models.length)} hint="merged across catalogues" />
        <Stat label="Price rows" value={fmtInt(prices.length)} hint="USD per 1M tokens" />
        <Stat label="News items" value={fmtInt(news.length)} hint="45-day window" />
        <Stat label="Status pages" value={fmtInt(status.length)} hint={status.every((p) => statusTone(p.indicator) === "ok") ? "all operational" : "incidents open"} />
        <Stat label="Globe points" value={fmtInt(geo.features)} hint={Object.entries(geo.counts).map(([k, v]) => `${v} ${k}`).join(" · ") || "run npm run geo"} />
        <Stat label="Last ingest" value={lastRun ? timeAgo(lastRun.at) : "never"} hint={lastRun ? `${lastRun.ok} ok · ${lastRun.unchanged} unchanged · ${lastRun.failed.length} failed` : "run npm run ingest"} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Latest news" className="xl:col-span-2" right={<Link href="/news" className="hover:text-ink">all →</Link>}>
          {latest.length ? (
            <ul className="divide-y divide-line/60">
              {latest.map((n) => (
                <li key={n.id} className="flex gap-3 py-2">
                  <span className="tnum w-16 shrink-0 font-mono text-xs text-muted">{timeAgo(n.publishedAt)}</span>
                  <div className="min-w-0">
                    <Ext href={n.link} className="text-sm text-ink hover:text-accent">
                      {n.title}
                    </Ext>
                    <div className="mt-0.5 text-xs text-muted">{n.publisher}</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No news yet. Run <code>npm run ingest</code>.</Empty>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel title="Service status" right={<Link href="/status" className="hover:text-ink">details →</Link>}>
            {status.length ? (
              <ul className="space-y-1.5">
                {status.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                    <Ext href={p.url} className="text-ink hover:text-accent">
                      {p.name}
                    </Ext>
                    <Badge tone={statusTone(p.indicator)}>{p.description ?? p.indicator ?? "unknown"}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No status data yet.</Empty>
            )}
          </Panel>

          <Panel title="Arena top 8 (text, overall)" right={arena.publishDate ? <span>published {arena.publishDate}</span> : null}>
            {top.length ? (
              <ol className="space-y-1">
                {top.map((r, i) => (
                  <li key={r.model + i} className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate">
                      <span className="mr-2 font-mono text-xs text-muted">{i + 1}.</span>
                      {r.model}
                    </span>
                    <span className="tnum font-mono text-xs text-muted">{Math.round(r.score)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <Empty>No arena data yet.</Empty>
            )}
            <div className="mt-3 text-[0.6875rem] text-muted">Source: LMArena leaderboard dataset (CC BY 4.0).</div>
          </Panel>
        </div>

        <Panel title="Releases & changelogs" right={<Link href="/news" className="hover:text-ink">all →</Link>}>
          {releases.length ? (
            <ul className="space-y-1.5">
              {releases.map((n) => (
                <li key={n.id} className="text-sm">
                  <Ext href={n.link} className="text-ink hover:text-accent">
                    {n.title}
                  </Ext>
                  <span className="ml-2 text-xs text-muted">
                    {n.publisher} · {timeAgo(n.publishedAt)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No release notes yet.</Empty>
          )}
        </Panel>

        <Panel title="Source health" className="xl:col-span-2" right={<Link href="/sources" className="hover:text-ink">registry →</Link>}>
          {stale.length ? (
            <ul className="space-y-1.5 text-sm">
              {stale.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-2">
                  <Badge tone={s.consecutiveFailures > 2 ? "bad" : "warn"}>{s.consecutiveFailures} fail</Badge>
                  <span className="font-mono text-xs">{s.id}</span>
                  <span className="truncate text-xs text-muted">{s.lastError}</span>
                  {s.staleSince ? <span className="text-xs text-muted">stale since {timeAgo(s.staleSince)}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-sm text-muted">All {sources.filter((s) => s.enabled).length} enabled sources fetched cleanly on their last run.</div>
          )}
        </Panel>
      </div>
    </>
  );
}
