import { Badge, Empty, Ext, PageHeader, Panel } from "@/components/ui";
import { MAJOR_CREATORS, fmtUsd, getModels, getPriceChanges, getPrices, timeAgo, type PriceRow } from "@/lib/data";

function isFirstParty(p: PriceRow, creator: string): boolean {
  const prov = p.provider.toLowerCase();
  if (prov === creator) return true;
  if (creator === "google" && (prov === "google" || prov === "gemini" || prov.startsWith("google-"))) return true;
  if (creator === "xai" && prov === "xai") return true;
  return false;
}

export default function PricingPage() {
  const { generatedAt, rows } = getPrices();
  const { models } = getModels();
  const byId = new Map(models.map((m) => [m.id, m]));
  const changes = getPriceChanges().slice(-40).reverse();

  // First-party list price per model from models.dev, with OpenRouter as a cross-check.
  const openrouter = new Map(rows.filter((p) => p.source === "openrouter").map((p) => [p.modelId, p]));
  const table = rows
    .filter((p) => p.source === "models-dev")
    .filter((p) => {
      const m = byId.get(p.modelId);
      return m && (m.kind === "chat" || m.kind === null) && MAJOR_CREATORS.includes(m.creator) && isFirstParty(p, m.creator) && !p.modelId.includes("@");
    })
    .filter((p, i, arr) => arr.findIndex((q) => q.modelId === p.modelId) === i)
    .map((p) => ({ p, m: byId.get(p.modelId)!, or: openrouter.get(p.modelId) ?? null }))
    .sort((a, b) => a.m.creator.localeCompare(b.m.creator) || (b.p.outputPerM ?? 0) - (a.p.outputPerM ?? 0));

  return (
    <>
      <PageHeader
        title="API pricing"
        subtitle="First-party list prices in USD per 1M tokens from models.dev, with the OpenRouter price for the same model as a cross-check. Every row links to the catalogue entry; the official pricing page is the source of truth."
        right={generatedAt ? <span>{rows.length.toLocaleString()} price rows · merged {timeAgo(generatedAt)}</span> : null}
      />
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="max-h-[75vh] overflow-auto rounded-lg border border-line bg-panel">
          {table.length ? (
            <table className="data">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Creator</th>
                  <th className="num">Input</th>
                  <th className="num">Output</th>
                  <th className="num">Cache read</th>
                  <th className="num">Cache write</th>
                  <th className="num" title="OpenRouter output price for the same model id">OR out</th>
                  <th>Released</th>
                </tr>
              </thead>
              <tbody>
                {table.map(({ p, m, or }) => {
                  const diff = or?.outputPerM && p.outputPerM ? or.outputPerM / p.outputPerM - 1 : null;
                  return (
                    <tr key={p.modelId}>
                      <td>
                        <Ext href={p.sourceUrl} className="text-ink hover:text-accent">
                          {m.name}
                        </Ext>
                        <div className="font-mono text-[0.6875rem] text-muted">{p.modelId}</div>
                      </td>
                      <td className="font-mono text-xs">{m.creator}</td>
                      <td className="num font-mono text-xs">{fmtUsd(p.inputPerM)}</td>
                      <td className="num font-mono text-xs">{fmtUsd(p.outputPerM)}</td>
                      <td className="num font-mono text-xs text-muted">{fmtUsd(p.cacheReadPerM)}</td>
                      <td className="num font-mono text-xs text-muted">{fmtUsd(p.cacheWritePerM)}</td>
                      <td className="num font-mono text-xs">
                        {or ? (
                          <span title={`OpenRouter: ${fmtUsd(or.inputPerM)} in / ${fmtUsd(or.outputPerM)} out`} className={diff !== null && Math.abs(diff) > 0.02 ? "text-warn" : "text-muted"}>
                            {fmtUsd(or.outputPerM)}
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="tnum font-mono text-xs text-muted">{m.releaseDate ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <Empty>No price data yet. Run <code>npm run ingest</code>.</Empty>
          )}
        </div>

        <Panel title="Recent price changes" right={<span>append-only diff log</span>}>
          {changes.length ? (
            <ul className="space-y-2 text-xs">
              {changes.map((c, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2">
                  <span className="tnum font-mono text-muted">{c.detectedAt.slice(0, 10)}</span>
                  <span className="font-mono">{c.modelId}</span>
                  <Badge>{c.provider}</Badge>
                  <span className="text-muted">{c.field}</span>
                  <span className="font-mono">
                    {fmtUsd(c.before)} → <span className={c.after !== null && c.before !== null && c.after < c.before ? "text-ok" : "text-warn"}>{fmtUsd(c.after)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-sm text-muted">
              No changes recorded yet. Each ingest diffs the new catalogue prices against <code>data/prices.json</code> and appends to <code>data/price_changes.json</code>; together with the upstream git history of LiteLLM and models.dev this is the price time series.
            </div>
          )}
        </Panel>
      </div>
      <p className="mt-3 text-xs text-muted">
        Pricing data from models.dev (MIT) and BerriAI/litellm (MIT); cross-check via OpenRouter public API. The official AWS Price List (Amazon Bedrock, us-east-1) and Azure Retail Prices (Foundry Models, eastus2) catalogues are ingested weekly into <code>data/prices.json</code> as providers <code>amazon-bedrock</code> and <code>azure</code>, with their published effective dates.
      </p>
    </>
  );
}
