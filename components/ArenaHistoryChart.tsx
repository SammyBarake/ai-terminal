import type { ArenaSeries } from "@/lib/arena-history";

/**
 * Server-rendered inline SVG line chart: arena Elo over time, one line per
 * model. No client JS; hover shows the model name through SVG <title>.
 * Each <title> must hold exactly one string child: React serialises title
 * content as one text node on the server, so several children fail hydration.
 * Categorical slots are the validated dark-surface palette from the dataviz
 * reference, assigned in fixed order by position in `series`.
 */

const SERIES_COLORS = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"];

const W = 760;
const H = 300;
const PAD = { top: 12, right: 16, bottom: 28, left: 44 };

function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || 1;
  const rough = span / count;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => span / s <= count) ?? pow * 10;
  const ticks: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) ticks.push(Math.round(v * 1000) / 1000);
  return ticks;
}

function monthTicks(t0: number, t1: number): Array<{ t: number; label: string }> {
  const out: Array<{ t: number; label: string }> = [];
  const d = new Date(t0);
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCMonth(d.getUTCMonth() + 1);
  const months = Math.max(1, Math.round((t1 - t0) / (30.44 * 86_400_000)));
  const every = months > 30 ? 6 : months > 14 ? 3 : months > 7 ? 2 : 1;
  while (d.getTime() <= t1) {
    if (d.getUTCMonth() % every === 0) {
      const label = d.getUTCMonth() === 0 ? String(d.getUTCFullYear()) : d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
      out.push({ t: d.getTime(), label });
    }
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  return out;
}

export function ArenaHistoryChart({ series, unit = "Elo" }: { series: ArenaSeries[]; unit?: string }) {
  const drawn = series.filter((s) => s.points.length >= 1).slice(0, SERIES_COLORS.length);
  if (!drawn.length) return null;

  const times = drawn.flatMap((s) => s.points.map((p) => Date.parse(p.date)));
  const ratings = drawn.flatMap((s) => s.points.map((p) => p.rating));
  const t0 = Math.min(...times);
  const t1 = Math.max(...times);
  const rMin = Math.min(...ratings);
  const rMax = Math.max(...ratings);
  const padR = Math.max(5, (rMax - rMin) * 0.08);
  const yTicks = niceTicks(rMin - padR, rMax + padR);
  const y0 = Math.min(rMin - padR, yTicks[0] ?? rMin);
  const y1 = Math.max(rMax + padR, yTicks.at(-1) ?? rMax);

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (t: number) => PAD.left + (t1 === t0 ? plotW / 2 : ((t - t0) / (t1 - t0)) * plotW);
  const y = (r: number) => PAD.top + plotH - ((r - y0) / (y1 - y0)) * plotH;
  const xTicks = monthTicks(t0, t1);

  const first = new Date(t0).toISOString().slice(0, 10);
  const last = new Date(t1).toISOString().slice(0, 10);

  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Arena ${unit} over time for ${drawn.length} models, ${first} to ${last}`} className="h-auto w-full font-mono text-[10px]">
        <title>{`Arena ${unit} over time, ${first} to ${last}`}</title>
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--color-line)" strokeWidth={1} />
            <text x={PAD.left - 6} y={y(v)} dy="0.32em" textAnchor="end" fill="var(--color-muted)">
              {Math.round(v)}
            </text>
          </g>
        ))}
        {xTicks.map((tk) => (
          <text key={tk.t} x={x(tk.t)} y={H - PAD.bottom + 16} textAnchor="middle" fill="var(--color-muted)">
            {tk.label}
          </text>
        ))}
        <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + plotH} y2={PAD.top + plotH} stroke="var(--color-line)" strokeWidth={1} />
        {drawn.map((s, i) => {
          const color = SERIES_COLORS[i];
          const d = s.points.map((p, j) => `${j ? "L" : "M"}${x(Date.parse(p.date)).toFixed(1)},${y(p.rating).toFixed(1)}`).join(" ");
          const end = s.points.at(-1)!;
          return (
            <g key={s.model}>
              <title>{`${s.model}${s.organization ? ` · ${s.organization}` : ""} · ${Math.round(end.rating)} ${unit} on ${end.date}`}</title>
              <path d={d} fill="none" stroke="transparent" strokeWidth={10} />
              <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              <circle cx={x(Date.parse(end.date))} cy={y(end.rating)} r={4} fill={color} stroke="var(--color-panel)" strokeWidth={2} />
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.6875rem] text-muted">
        {drawn.map((s, i) => (
          <span key={s.model} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-3 rounded" style={{ backgroundColor: SERIES_COLORS[i] }} aria-hidden="true" />
            <span className="text-ink">{s.model}</span>
            <span className="tnum">{Math.round(s.points.at(-1)!.rating)}</span>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
