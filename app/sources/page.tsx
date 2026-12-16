import { Badge, Ext, PageHeader } from "@/components/ui";
import { getSources, timeAgo } from "@/lib/data";

const ORDER = ["models", "pricing", "benchmarks", "companies", "plans", "status", "news", "releases", "research", "geo"];

export default function SourcesPage() {
  const { generatedAt, sources } = getSources();
  const groups = ORDER.map((cat) => [cat, sources.filter((s) => s.category === cat)] as const).filter(([, list]) => list.length);
  return (
    <>
      <PageHeader
        title="Sources & attribution"
        subtitle="Every upstream the ingest touches, its licence as recorded in the registry, and when it last changed. This page doubles as the attribution notice required by the CC BY and API terms."
        right={generatedAt ? <span>{sources.length} sources · written {timeAgo(generatedAt)}</span> : null}
      />
      <div className="space-y-6">
        {groups.map(([cat, list]) => (
          <section key={cat}>
            <h2 className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-muted">{cat}</h2>
            <div className="overflow-auto rounded-lg border border-line bg-panel">
              <table className="data">
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Kind</th>
                    <th>Cadence</th>
                    <th>Licence / terms</th>
                    <th>Attribution</th>
                    <th>Last change</th>
                    <th>Health</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((s) => (
                    <tr key={s.id} className={s.enabled ? "" : "opacity-50"}>
                      <td>
                        <Ext href={s.homepage ?? s.url} className="text-ink">
                          {s.name}
                        </Ext>
                        <div className="font-mono text-[0.6875rem] text-muted">{s.url}</div>
                        {s.notes ? <div className="mt-0.5 text-[0.6875rem] text-muted">{s.notes}</div> : null}
                      </td>
                      <td>
                        <Badge>{s.kind}</Badge>
                      </td>
                      <td className="font-mono text-xs">{s.cadence}</td>
                      <td className="max-w-xs text-xs text-muted">{s.licence}</td>
                      <td className="max-w-xs text-xs">{s.attribution ? <span className={s.attributionRequired ? "text-ink" : "text-muted"}>{s.attribution}</span> : <span className="text-muted">—</span>}</td>
                      <td className="tnum font-mono text-xs text-muted">{timeAgo(s.lastChangedAt)}</td>
                      <td>
                        {!s.enabled ? (
                          <Badge>disabled</Badge>
                        ) : s.consecutiveFailures > 0 ? (
                          <Badge tone={s.consecutiveFailures > 2 ? "bad" : "warn"} title={s.lastError ?? undefined}>
                            {s.consecutiveFailures} fail
                          </Badge>
                        ) : s.fetchedAt ? (
                          <Badge tone="ok">ok</Badge>
                        ) : (
                          <Badge>not run</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
      <p className="mt-6 text-xs text-muted">
        Globe data: Wikidata (CC0), Epoch AI data centres (CC BY 4.0), © OpenStreetMap contributors (Nominatim geocoding, ODbL), huggingface/ai-deadlines (MIT), Natural Earth (public domain), NASA Earth Observatory Black Marble (credit NASA). Third-party library notices are in THIRD_PARTY_NOTICES.md.
      </p>
    </>
  );
}
