import { Badge, Empty, Ext, PageHeader, Panel, statusTone } from "@/components/ui";
import { getNews, getStatus, timeAgo } from "@/lib/data";

export default function StatusPage() {
  const { generatedAt, pages } = getStatus();
  const statusFeed = getNews().items.filter((n) => n.category === "status").slice(0, 20);
  return (
    <>
      <PageHeader title="Service status" subtitle="Live summaries from each provider's Statuspage / incident.io JSON, polled on the frequent cadence." right={generatedAt ? <span>updated {timeAgo(generatedAt)}</span> : null} />
      {pages.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {pages.map((p) => (
            <Panel key={p.id} title={<Ext href={p.url}>{p.name}</Ext>} right={<Badge tone={statusTone(p.indicator)}>{p.description ?? p.indicator ?? "unknown"}</Badge>}>
              {p.incidents.length ? (
                <ul className="mb-3 space-y-1.5">
                  {p.incidents.map((i, k) => (
                    <li key={k} className="text-sm">
                      <Badge tone={statusTone(i.impact ?? i.status)}>{i.status}</Badge>{" "}
                      {i.url ? (
                        <Ext href={i.url} className="text-ink">
                          {i.name}
                        </Ext>
                      ) : (
                        i.name
                      )}
                      <span className="ml-2 text-xs text-muted">{timeAgo(i.updatedAt)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <ul className="grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
                {p.components.map((c) => (
                  <li key={c.name} className="flex items-center justify-between gap-2">
                    <span className="truncate text-muted">{c.name}</span>
                    <span className={statusTone(c.status) === "ok" ? "text-ok" : statusTone(c.status) === "bad" ? "text-bad" : "text-warn"}>●</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 text-[0.6875rem] text-muted">page updated {timeAgo(p.updatedAt)} · fetched {timeAgo(p.fetchedAt)}</div>
            </Panel>
          ))}
        </div>
      ) : (
        <Empty>No status data yet. Run <code>npm run ingest:frequent</code>.</Empty>
      )}
      {statusFeed.length ? (
        <Panel title="Status feeds (xAI and others without JSON)" className="mt-4">
          <ul className="space-y-1 text-sm">
            {statusFeed.map((n) => (
              <li key={n.id}>
                <span className="mr-2 font-mono text-xs text-muted">{timeAgo(n.publishedAt)}</span>
                <Ext href={n.link} className="text-ink">
                  {n.title}
                </Ext>
                <span className="ml-2 text-xs text-muted">{n.publisher}</span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </>
  );
}
