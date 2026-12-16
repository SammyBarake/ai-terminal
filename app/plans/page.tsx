import { Badge, Ext, PageHeader, Panel } from "@/components/ui";
import { fmtUsd, getPlanChanges, getPlanWatch, getPlans, timeAgo } from "@/lib/data";

function watchTone(status: string) {
  if (status === "ok") return "ok" as const;
  if (status === "manual") return "neutral" as const;
  if (status.startsWith("error") || status === "blocked-by-robots") return "bad" as const;
  return "warn" as const;
}

export default function PlansPage() {
  const vendors = getPlans();
  const watch = getPlanWatch();
  const changes = getPlanChanges().slice(-30).reverse();
  return (
    <>
      <PageHeader
        title="Consumer plans"
        subtitle="No vendor exposes plan pricing or usage limits through an API, so this table is hand-curated in data/plans.json with a verification date per tier. The watcher below hashes each official page (robots.txt permitting) and logs a change so you know when to re-verify."
      />
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          {vendors.map((v) => (
            <Panel key={v.id} title={v.name} right={<Ext href={v.sourceUrl}>pricing page</Ext>}>
              {v.tiers.length ? (
                <table className="data">
                  <thead>
                    <tr>
                      <th>Tier</th>
                      <th className="num">USD / month</th>
                      <th>Limits</th>
                      <th>Verified</th>
                    </tr>
                  </thead>
                  <tbody>
                    {v.tiers.map((t) => (
                      <tr key={t.id}>
                        <td>{t.name}</td>
                        <td className="num font-mono text-xs">{t.priceUsdMonthly === null ? <span className="text-warn">fill in</span> : fmtUsd(t.priceUsdMonthly, 0)}</td>
                        <td className="text-xs text-muted">{t.limits ?? "—"}</td>
                        <td className="tnum font-mono text-xs">{t.verifiedAt ? t.verifiedAt : <span className="text-warn">unverified</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-sm text-muted">No tiers entered yet. Fill them in from the pricing page.</div>
              )}
            </Panel>
          ))}
        </div>
        <div className="space-y-4">
          <Panel title="Page watcher">
            {watch.length ? (
              <ul className="space-y-2 text-xs">
                {watch.map((w) => (
                  <li key={w.id}>
                    <div className="flex items-center gap-2">
                      <Badge tone={watchTone(w.status)}>{w.status}</Badge>
                      <span className="font-mono">{w.vendor}</span>
                      <span className="text-muted">{w.mode}</span>
                    </div>
                    <div className="mt-0.5 text-muted">
                      <Ext href={w.url} className="text-muted">
                        {w.url.replace(/^https?:\/\//, "")}
                      </Ext>
                      {" · "}changed {timeAgo(w.lastChangedAt)} · checked {timeAgo(w.lastCheckedAt)}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-sm text-muted">Run the daily ingest to populate.</div>
            )}
          </Panel>
          <Panel title="Detected changes">
            {changes.length ? (
              <ul className="space-y-1 text-xs">
                {changes.map((c, i) => (
                  <li key={i}>
                    <span className="tnum mr-2 font-mono text-muted">{c.detectedAt.slice(0, 10)}</span>
                    {c.vendor} <span className="text-muted">({c.mode})</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-sm text-muted">None yet. The first run only records a baseline.</div>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
