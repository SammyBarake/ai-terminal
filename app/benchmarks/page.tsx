import { ArenaHistoryChart } from "@/components/ArenaHistoryChart";
import { Badge, Empty, Ext, PageHeader, Panel } from "@/components/ui";
import { arenaSeries, getArenaHistory } from "@/lib/arena-history";
import { fmtUsd, getBenchmark, timeAgo, type BenchmarkRow } from "@/lib/data";

function Table({ rows, unit, extra }: { rows: BenchmarkRow[]; unit: string; extra?: Array<{ key: string; label: string; fmt?: (v: unknown) => string }> }) {
  if (!rows.length) return <Empty>No data yet.</Empty>;
  return (
    <div className="max-h-[60vh] overflow-auto">
      <table className="data">
        <thead>
          <tr>
            <th className="num">#</th>
            <th>Model</th>
            <th>Org</th>
            <th className="num">{unit}</th>
            {extra?.map((e) => (
              <th key={e.key} className="num">
                {e.label}
              </th>
            ))}
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={`${r.model}-${i}`}>
              <td className="num font-mono text-xs text-muted">{i + 1}</td>
              <td>{r.model}</td>
              <td className="text-xs text-muted">{r.organization ?? "—"}</td>
              <td className="num font-mono text-xs">{r.scoreUnit === "percent" ? `${r.score.toFixed(1)}%` : r.scoreUnit === "fraction" ? `${(r.score * 100).toFixed(1)}%` : Math.round(r.score)}</td>
              {extra?.map((e) => {
                const v = r.extra?.[e.key];
                return (
                  <td key={e.key} className="num font-mono text-xs text-muted">
                    {v === null || v === undefined ? "—" : e.fmt ? e.fmt(v) : String(v)}
                  </td>
                );
              })}
              <td className="tnum font-mono text-xs text-muted">{r.scoreDate ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function BenchmarksPage() {
  const arena = getBenchmark("lmarena");
  const swe = getBenchmark("swebench");
  const aider = getBenchmark("aider");
  const epoch = getBenchmark("epoch");

  const arenaText = arena.rows.filter((r) => r.benchmark === "lmarena:text/overall").sort((a, b) => b.score - a.score).slice(0, 40);
  const arenaWebdev = arena.rows.filter((r) => r.benchmark.startsWith("lmarena:webdev/")).sort((a, b) => b.score - a.score).slice(0, 25);
  const sweVerified = swe.rows
    .filter((r) => r.benchmark === "swe-bench:Verified")
    .sort((a, b) => b.score - a.score)
    .slice(0, 30);
  const aiderRows = aider.rows.sort((a, b) => b.score - a.score).slice(0, 30);
  const epochBenchmarks = Object.entries(epoch.benchmarks ?? {}).sort((a, b) => b[1] - a[1]);
  const epochGpqa = epoch.rows.filter((r) => r.benchmark === "epoch:gpqa_diamond").sort((a, b) => b.score - a.score).slice(0, 25);

  // Elo history for the current top 8, from data/history/lmarena (npm run backfill:lmarena).
  const history = getArenaHistory("text/overall");
  const top8 = [...new Set(arenaText.map((r) => r.model))].slice(0, 8);
  const historySeries = arenaSeries(history, top8).filter((s) => s.points.length >= 1);
  const historyRange = history.length ? `${history[0].date} → ${history[history.length - 1].date} · ${history.length} leaderboards` : null;

  return (
    <>
      <PageHeader title="Benchmarks" subtitle="Independent leaderboards with machine-readable exports. Scores are shown as published; where a source carries its own evaluation date it is used as the score date, otherwise the fetch date." />
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel
          className="xl:col-span-2"
          title="LMArena · text · overall · Elo over time, current top 8"
          right={
            <span>
              {historyRange ? `${historyRange} · ` : ""}
              <Badge tone="accent">CC BY 4.0</Badge>
            </span>
          }
        >
          {historySeries.length ? (
            <ArenaHistoryChart series={historySeries} />
          ) : (
            <Empty>
              No arena history yet. Run <code>npm run backfill:lmarena</code> to load every published leaderboard from the dataset&rsquo;s <code>full</code> split.
            </Empty>
          )}
          <div className="mt-3 text-[0.6875rem] text-muted">
            Arena scores: LMArena leaderboard dataset, <Ext href="https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset">huggingface.co/datasets/lmarena-ai/leaderboard-dataset</Ext> (CC BY 4.0). One point per published leaderboard; a line starts when the model first appears on the board. Names published as slugs before 2026-10-15 are matched to today&rsquo;s display names by ignoring case and punctuation.
          </div>
        </Panel>
        <Panel
          title="LMArena · text · overall"
          right={
            <span>
              {arena.publishDate ? `published ${arena.publishDate}` : ""} · <Badge tone="accent">CC BY 4.0</Badge>
            </span>
          }
        >
          <Table rows={arenaText} unit="Elo" extra={[{ key: "votes", label: "votes", fmt: (v) => Number(v).toLocaleString() }]} />
        </Panel>
        <Panel title="LMArena · webdev" right={<Badge tone="accent">CC BY 4.0</Badge>}>
          <Table rows={arenaWebdev} unit="Elo" />
        </Panel>
        <Panel title="SWE-bench Verified · % resolved" right={<Badge tone="warn">CC BY-NC 4.0</Badge>}>
          <Table
            rows={sweVerified}
            unit="resolved"
            extra={[
              { key: "agent", label: "agent" },
              { key: "checked", label: "verified", fmt: (v) => (v ? "✓" : "") },
              { key: "totalCostUsd", label: "cost", fmt: (v) => fmtUsd(Number(v), 0) },
            ]}
          />
          <div className="mt-2 text-[0.6875rem] text-muted">Only entries marked verified were re-run by the SWE-bench maintainers. Data licensed CC BY-NC 4.0: non-commercial use only.</div>
        </Panel>
        <Panel title="Aider polyglot · pass rate" right={<Badge>Apache-2.0</Badge>}>
          <Table
            rows={aiderRows}
            unit="pass@2"
            extra={[
              { key: "editFormat", label: "format" },
              { key: "totalCostUsd", label: "cost", fmt: (v) => fmtUsd(Number(v), 2) },
            ]}
          />
        </Panel>
        <Panel title="Epoch AI · GPQA Diamond" right={<Badge tone="accent">CC BY 4.0</Badge>}>
          <Table rows={epochGpqa} unit="accuracy" extra={[{ key: "stderr", label: "±", fmt: (v) => Number(v).toFixed(3) }]} />
        </Panel>
        <Panel title="Epoch AI · benchmark files ingested" right={epoch.fetchedAt ? <span>fetched {timeAgo(epoch.fetchedAt)}</span> : null}>
          {epochBenchmarks.length ? (
            <div className="flex flex-wrap gap-1.5">
              {epochBenchmarks.map(([name, n]) => (
                <Badge key={name}>
                  {name} · {n}
                </Badge>
              ))}
            </div>
          ) : (
            <Empty>Run the daily ingest to download benchmark_data.zip.</Empty>
          )}
          <div className="mt-3 text-[0.6875rem] text-muted">
            Epoch AI, &ldquo;AI Benchmarking Hub&rdquo;, <Ext href="https://epoch.ai/benchmarks">epoch.ai/benchmarks</Ext> (CC BY 4.0). Files ending in <code>_external</code> mirror third-party results and keep their upstream licences.
          </div>
        </Panel>
      </div>
      <p className="mt-3 text-xs text-muted">
        Attribution: LMArena leaderboard dataset (CC BY 4.0); Epoch AI Benchmarking Hub (CC BY 4.0); SWE-bench (CC BY-NC 4.0); Aider (Apache-2.0).
      </p>
    </>
  );
}
