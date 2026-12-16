import { Badge, Empty, Ext, PageHeader, Panel } from "@/components/ui";
import { fmtInt, fmtUsdBig, getCompanyFacts, getCompanyProfiles, getCompanySeeds, getWikidataCompanies, timeAgo, type FactValue } from "@/lib/data";

/** Latest full-fiscal-year value (duration ≥ 300 days) for a concept, from 10-K / 20-F. */
function latestAnnual(values: FactValue[] | undefined): FactValue | null {
  if (!values) return null;
  return (
    values
      .filter((v) => (v.form === "10-K" || v.form === "20-F") && v.start && Date.parse(v.end) - Date.parse(v.start) > 300 * 86_400_000)
      .sort((a, b) => (a.end < b.end ? 1 : -1))[0] ?? null
  );
}
function latestInstant(values: FactValue[] | undefined): FactValue | null {
  if (!values) return null;
  return values.filter((v) => v.form === "10-K" || v.form === "20-F").sort((a, b) => (a.end < b.end ? 1 : -1))[0] ?? null;
}

export default function CompaniesPage() {
  const seeds = getCompanySeeds();
  const profiles = new Map(getCompanyProfiles().map((p) => [p.id, p]));
  const wiki = new Map(getWikidataCompanies().map((w) => [w.id, w]));

  return (
    <>
      <PageHeader
        title="Companies"
        subtitle="Public companies from SEC EDGAR (public domain): latest annual XBRL facts and recent filings. Labs and startups from Wikidata (CC0). Private valuations and funding rounds have no free licensed source and are intentionally absent."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {seeds.map((c) => {
          const p = c.cik ? profiles.get(c.id) : undefined;
          const w = wiki.get(c.id);
          const facts = c.cik ? getCompanyFacts(c.cik) : null;
          const rev = latestAnnual(facts?.concepts.Revenues?.values ?? facts?.concepts.RevenueFromContractWithCustomerExcludingAssessedTax?.values);
          const ni = latestAnnual(facts?.concepts.NetIncomeLoss?.values);
          const rd = latestAnnual(facts?.concepts.ResearchAndDevelopmentExpense?.values);
          const capex = latestAnnual(facts?.concepts.PaymentsToAcquirePropertyPlantAndEquipment?.values);
          const cash = latestInstant(facts?.concepts.CashAndCashEquivalentsAtCarryingValue?.values);
          return (
            <Panel
              key={c.id}
              title={
                <span>
                  {c.name} {c.ticker ? <Badge tone="accent">{c.ticker}</Badge> : <Badge>{c.kind}</Badge>}
                </span>
              }
              right={p ? <span>EDGAR {timeAgo(p.fetchedAt)}</span> : w ? <span>Wikidata</span> : null}
            >
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                {w?.inception ? (
                  <>
                    <dt className="text-muted">Founded</dt>
                    <dd className="tnum font-mono">{w.inception}</dd>
                  </>
                ) : null}
                {w?.employees ? (
                  <>
                    <dt className="text-muted">Employees (Wikidata)</dt>
                    <dd className="tnum font-mono">{fmtInt(w.employees)}</dd>
                  </>
                ) : null}
                {w?.headquarters.length ? (
                  <>
                    <dt className="text-muted">HQ</dt>
                    <dd>{w.headquarters.join(" · ")}</dd>
                  </>
                ) : null}
                {p?.sicDescription ? (
                  <>
                    <dt className="text-muted">SIC</dt>
                    <dd>{p.sicDescription}</dd>
                  </>
                ) : null}
                {rev ? (
                  <>
                    <dt className="text-muted">Revenue FY{rev.fy}</dt>
                    <dd className="tnum font-mono">{fmtUsdBig(rev.val)}</dd>
                  </>
                ) : null}
                {ni ? (
                  <>
                    <dt className="text-muted">Net income FY{ni.fy}</dt>
                    <dd className="tnum font-mono">{fmtUsdBig(ni.val)}</dd>
                  </>
                ) : null}
                {rd ? (
                  <>
                    <dt className="text-muted">R&amp;D FY{rd.fy}</dt>
                    <dd className="tnum font-mono">{fmtUsdBig(rd.val)}</dd>
                  </>
                ) : null}
                {capex ? (
                  <>
                    <dt className="text-muted">Capex FY{capex.fy}</dt>
                    <dd className="tnum font-mono">{fmtUsdBig(capex.val)}</dd>
                  </>
                ) : null}
                {cash ? (
                  <>
                    <dt className="text-muted">Cash ({cash.end})</dt>
                    <dd className="tnum font-mono">{fmtUsdBig(cash.val)}</dd>
                  </>
                ) : null}
              </dl>
              {p ? (
                <div className="mt-3">
                  <div className="mb-1 font-mono text-[0.6875rem] uppercase tracking-wider text-muted">Recent filings</div>
                  <ul className="space-y-0.5 text-xs">
                    {p.filings.slice(0, 6).map((f) => (
                      <li key={f.accession} className="flex gap-2">
                        <span className="tnum w-20 shrink-0 font-mono text-muted">{f.filingDate}</span>
                        <Ext href={f.url} className="font-mono">
                          {f.form}
                        </Ext>
                        {f.items ? <span className="truncate text-muted">items {f.items}</span> : null}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 text-[0.6875rem] text-muted">
                    <Ext href={p.atomFeed}>8-K Atom feed</Ext> · {p.website ? <Ext href={p.website}>{p.website.replace(/^https?:\/\//, "")}</Ext> : null}
                  </div>
                </div>
              ) : !w ? (
                <div className="mt-2 text-xs text-muted">{c.notes ?? (c.qid ? "Run npm run geo to pull Wikidata facts." : "No QID or CIK yet.")}</div>
              ) : null}
            </Panel>
          );
        })}
      </div>
      {!seeds.length ? <Empty>Add companies to data/companies.json.</Empty> : null}
      <p className="mt-3 text-xs text-muted">SEC EDGAR data is public domain; access follows the SEC fair-access policy (≤10 requests/s, declared User-Agent). Wikidata CC0. XBRL concepts shown: Revenues, NetIncomeLoss, ResearchAndDevelopmentExpense, PaymentsToAcquirePropertyPlantAndEquipment, CashAndCashEquivalentsAtCarryingValue.</p>
    </>
  );
}
