"use client";

import { useMemo, useState } from "react";
import type { ModelRow } from "@/lib/data";

function fmt(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 ? 1 : 0)}M`;
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return String(n);
}

function YesNo({ v }: { v: boolean | null }) {
  if (v === null) return <span className="text-muted">—</span>;
  return v ? <span className="text-ok">●</span> : <span className="text-muted">○</span>;
}

export default function ModelsTable({ rows }: { rows: ModelRow[] }) {
  const [q, setQ] = useState("");
  const [creator, setCreator] = useState("all");
  const [openOnly, setOpenOnly] = useState(false);
  const creators = useMemo(() => Array.from(new Set(rows.map((r) => r.creator))).sort(), [rows]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (creator !== "all" && r.creator !== creator) return false;
      if (openOnly && r.openWeights !== true) return false;
      if (needle && !`${r.id} ${r.name}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [rows, q, creator, openOnly]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="filter by name or id…"
          className="w-64 rounded border border-line bg-panel-2 px-2 py-1 font-mono text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
        />
        <select value={creator} onChange={(e) => setCreator(e.target.value)} className="rounded border border-line bg-panel-2 px-2 py-1 font-mono text-xs text-ink">
          <option value="all">all creators</option>
          {creators.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 font-mono text-xs text-muted">
          <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} /> open weights only
        </label>
        <span className="ml-auto font-mono text-xs text-muted">{filtered.length} rows</span>
      </div>
      <div className="max-h-[70vh] overflow-auto rounded-lg border border-line bg-panel">
        <table className="data">
          <thead>
            <tr>
              <th>Model</th>
              <th>Creator</th>
              <th>Released</th>
              <th>Knowledge</th>
              <th className="num">Context</th>
              <th className="num">Max out</th>
              <th>Input</th>
              <th title="open weights">Open</th>
              <th title="reasoning">Rsn</th>
              <th title="tool calling">Tools</th>
              <th>Deprecates</th>
              <th className="num" title="number of hosting providers seen">Hosts</th>
              <th>Sources</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td>
                  <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-ink hover:text-accent">
                    {r.name}
                  </a>
                  <div className="font-mono text-[0.6875rem] text-muted">{r.id}</div>
                </td>
                <td className="font-mono text-xs">{r.creator}</td>
                <td className="tnum font-mono text-xs">{r.releaseDate ?? "—"}</td>
                <td className="tnum font-mono text-xs">{r.knowledgeCutoff ?? "—"}</td>
                <td className="num font-mono text-xs">{fmt(r.contextWindow)}</td>
                <td className="num font-mono text-xs">{fmt(r.maxOutput)}</td>
                <td className="font-mono text-[0.6875rem] text-muted">{r.inputModalities.join(",") || "—"}</td>
                <td>
                  <YesNo v={r.openWeights} />
                </td>
                <td>
                  <YesNo v={r.reasoning} />
                </td>
                <td>
                  <YesNo v={r.toolCall} />
                </td>
                <td className="tnum font-mono text-xs text-warn">{r.deprecationDate ?? ""}</td>
                <td className="num font-mono text-xs">{r.hostedBy.length}</td>
                <td className="font-mono text-[0.6875rem] text-muted">{r.sources.join(" ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
