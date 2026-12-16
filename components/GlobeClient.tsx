"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GlobeMethods } from "react-globe.gl";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import countriesTopo from "world-atlas/countries-110m.json";

const Globe = dynamic(() => import("react-globe.gl"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center font-mono text-xs text-muted">loading globe…</div>,
});

export interface PointProps {
  id: string;
  name: string;
  kind: string;
  operator: string | null;
  city: string | null;
  country: string | null;
  powerMw: number | null;
  h100e: number | null;
  start: string | null;
  end: string | null;
  url: string | null;
  source: string;
  licence: string;
  approx: boolean;
}
interface Feature {
  geometry: { coordinates: [number, number] };
  properties: PointProps;
}
type Pt = PointProps & { lat: number; lng: number };

const COLORS: Record<string, string> = {
  lab: "#4cc9f0",
  hq: "#8b98a8",
  datacenter: "#f7b32b",
  conference: "#a78bfa",
  event: "#3fb950",
  cloud_region: "#f472b6",
};
const KINDS = Object.keys(COLORS);

export default function GlobeClient({ textureUrl }: { textureUrl: string | null }) {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [points, setPoints] = useState<Pt[]>([]);
  const [attribution, setAttribution] = useState<Array<{ name: string; licence: string; url: string }>>([]);
  const [selected, setSelected] = useState<Pt | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [webgl, setWebgl] = useState<boolean | null>(null);

  useEffect(() => {
    // Probe WebGL after paint; a synchronous probe here would block first render.
    const id = requestAnimationFrame(() => {
      try {
        const c = document.createElement("canvas");
        setWebgl(!!(c.getContext("webgl2") || c.getContext("webgl")));
      } catch {
        setWebgl(false);
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.floor(e.contentRect.width), h: Math.floor(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    fetch("/data/points.geojson")
      .then((r) => (r.ok ? r.json() : { features: [] }))
      .then((fc: { features: Feature[] }) =>
        setPoints(fc.features.map((f) => ({ ...f.properties, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }))),
      )
      .catch(() => setPoints([]));
    fetch("/data/geo-attribution.json")
      .then((r) => (r.ok ? r.json() : { entries: [] }))
      .then((a: { entries: Array<{ name: string; licence: string; url: string }> }) => setAttribution(a.entries))
      .catch(() => undefined);
  }, []);

  const countries = useMemo(() => {
    const topo = countriesTopo as unknown as Topology<{ countries: GeometryCollection }>;
    return feature(topo, topo.objects.countries).features;
  }, []);

  const visible = useMemo(() => points.filter((p) => !hidden.has(p.kind)), [points, hidden]);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of points) c[p.kind] = (c[p.kind] ?? 0) + 1;
    return c;
  }, [points]);

  const toggle = (k: string) =>
    setHidden((h) => {
      const n = new Set(h);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  if (webgl === false) {
    return (
      <div className="rounded-lg border border-line bg-panel p-4">
        <p className="mb-3 text-sm text-muted">WebGL is not available in this browser, so here is the point list instead.</p>
        <table className="data">
          <thead>
            <tr>
              <th>Name</th>
              <th>Kind</th>
              <th>Place</th>
              <th className="num">Lat</th>
              <th className="num">Lon</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td className="font-mono text-xs">{p.kind}</td>
                <td className="text-xs text-muted">{[p.city, p.country].filter(Boolean).join(", ")}</td>
                <td className="num font-mono text-xs">{p.lat.toFixed(3)}</td>
                <td className="num font-mono text-xs">{p.lng.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
      <div ref={wrapRef} className="relative h-[70vh] min-h-[480px] overflow-hidden rounded-lg border border-line bg-black">
        <Globe
          ref={globeRef}
          width={size.w}
          height={size.h}
          backgroundColor="rgba(0,0,0,0)"
          globeImageUrl={textureUrl ?? undefined}
          showAtmosphere
          atmosphereColor="#4cc9f0"
          atmosphereAltitude={0.18}
          polygonsData={countries}
          polygonCapColor={() => (textureUrl ? "rgba(76,201,240,0.03)" : "rgba(30,39,51,0.9)")}
          polygonSideColor={() => "rgba(0,0,0,0)"}
          polygonStrokeColor={() => (textureUrl ? "rgba(139,152,168,0.25)" : "rgba(139,152,168,0.5)")}
          polygonAltitude={0.004}
          pointsData={visible}
          pointLat="lat"
          pointLng="lng"
          pointColor={(d) => COLORS[(d as Pt).kind] ?? "#ffffff"}
          pointAltitude={(d) => {
            const p = d as Pt;
            if (p.kind === "datacenter") return Math.min(0.45, 0.04 + (p.h100e ?? 0) / 3_000_000);
            return 0.025;
          }}
          pointRadius={(d) => ((d as Pt).kind === "datacenter" ? 0.45 : 0.3)}
          pointLabel={(d) => {
            const p = d as Pt;
            return `<div style="font:12px ui-monospace,monospace;background:#0d1117;border:1px solid #1e2733;padding:6px 8px;border-radius:6px;color:#e6edf3"><b>${p.name}</b><br/><span style="color:#8b98a8">${p.kind}${p.operator ? " · " + p.operator : ""}${p.city ? " · " + p.city : ""}</span></div>`;
          }}
          onPointClick={(d) => {
            const p = d as Pt;
            setSelected(p);
            globeRef.current?.pointOfView({ lat: p.lat, lng: p.lng, altitude: 1.2 }, 800);
          }}
          onGlobeReady={() => {
            const g = globeRef.current;
            if (!g) return;
            g.pointOfView({ lat: 30, lng: -30, altitude: 2.1 }, 0);
            const controls = g.controls();
            controls.autoRotate = true;
            controls.autoRotateSpeed = 0.35;
          }}
        />
        <div className="pointer-events-none absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 font-mono text-[0.625rem] text-muted">
          {textureUrl ? "NASA Earth Observatory Black Marble · " : ""}Natural Earth · © OpenStreetMap contributors · Wikidata CC0 · Epoch AI CC BY 4.0
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-lg border border-line bg-panel p-4">
          <div className="mb-2 font-mono text-[0.6875rem] uppercase tracking-wider text-muted">Layers</div>
          <ul className="space-y-1.5">
            {KINDS.filter((k) => counts[k]).map((k) => (
              <li key={k}>
                <button onClick={() => toggle(k)} className={`flex w-full items-center justify-between gap-2 rounded px-2 py-1 text-left text-sm hover:bg-panel-2 ${hidden.has(k) ? "opacity-40" : ""}`}>
                  <span className="flex items-center gap-2">
                    <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLORS[k] }} />
                    {k}
                  </span>
                  <span className="font-mono text-xs text-muted">{counts[k]}</span>
                </button>
              </li>
            ))}
          </ul>
          {!points.length ? <p className="mt-2 text-xs text-muted">No points yet: run <code>npm run geo</code>.</p> : null}
        </div>

        <div className="rounded-lg border border-line bg-panel p-4">
          <div className="mb-2 font-mono text-[0.6875rem] uppercase tracking-wider text-muted">Selected</div>
          {selected ? (
            <div className="text-sm">
              <div className="font-semibold">{selected.name}</div>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                <dt className="text-muted">kind</dt>
                <dd className="font-mono">{selected.kind}</dd>
                {selected.operator ? (
                  <>
                    <dt className="text-muted">operator</dt>
                    <dd>{selected.operator}</dd>
                  </>
                ) : null}
                {selected.city || selected.country ? (
                  <>
                    <dt className="text-muted">place</dt>
                    <dd>{[selected.city, selected.country].filter(Boolean).join(", ")}</dd>
                  </>
                ) : null}
                {selected.powerMw ? (
                  <>
                    <dt className="text-muted">power</dt>
                    <dd className="font-mono">{selected.powerMw.toLocaleString()} MW</dd>
                  </>
                ) : null}
                {selected.h100e ? (
                  <>
                    <dt className="text-muted">H100e</dt>
                    <dd className="font-mono">{Math.round(selected.h100e).toLocaleString()}</dd>
                  </>
                ) : null}
                {selected.start ? (
                  <>
                    <dt className="text-muted">dates</dt>
                    <dd className="font-mono">
                      {selected.start}
                      {selected.end ? ` → ${selected.end}` : ""}
                    </dd>
                  </>
                ) : null}
                <dt className="text-muted">coords</dt>
                <dd className="font-mono">
                  {selected.lat.toFixed(4)}, {selected.lng.toFixed(4)}
                  {selected.approx ? <span className="ml-1 text-warn">(approx.)</span> : null}
                </dd>
                <dt className="text-muted">source</dt>
                <dd className="text-muted">
                  {selected.source} · {selected.licence}
                </dd>
              </dl>
              {selected.url ? (
                <a href={selected.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-xs text-accent hover:underline">
                  open source link ↗
                </a>
              ) : null}
            </div>
          ) : (
            <p className="text-xs text-muted">Click a point.</p>
          )}
        </div>

        <div className="rounded-lg border border-line bg-panel p-4 text-xs text-muted">
          <div className="mb-2 font-mono text-[0.6875rem] uppercase tracking-wider">Attribution</div>
          <ul className="space-y-1">
            {attribution.map((a) => (
              <li key={a.name}>
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
                  {a.name}
                </a>{" "}
                · {a.licence}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
