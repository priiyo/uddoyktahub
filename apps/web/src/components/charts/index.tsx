"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver((e) => setW(e[0].contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const PALETTE = ["#0f5c4d", "#e8a33d", "#2563a8", "#6b4ab0", "#16794a", "#b42318", "#7a8199"];

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

export type Series = { name: string; values: number[]; color?: string };

/** Area/line chart with hover crosshair. */
/** Axis ticks: keep the caller's format when short, else abbreviate (k = thousand, L = lakh) so labels fit the gutter. */
function axisLabel(format: (n: number) => string, n: number) {
  const full = format(n);
  if (full.length <= 6) return full;
  const prefix = /^[^\d০-৯]+/.exec(full)?.[0] ?? "";
  const bn = /[০-৯]/.test(full);
  const v = n >= 1e5 ? `${+(n / 1e5).toFixed(1)}L` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : String(Math.round(n));
  return prefix + (bn ? v.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]).replace("L", " লা").replace("k", "হা") : v);
}

export function AreaChart({ labels, series, height = 220, format = (n) => String(n), className }: { labels: string[]; series: Series[]; height?: number; format?: (n: number) => string; className?: string }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 44, r: 12, t: 12, b: 26 };
  const max = niceMax(Math.max(...series.flatMap((s) => s.values), 1));
  const iw = Math.max(0, w - pad.l - pad.r);
  const ih = height - pad.t - pad.b;
  const x = (i: number) => pad.l + (labels.length <= 1 ? 0 : (i / (labels.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const step = Math.ceil(labels.length / Math.max(1, Math.floor(iw / 64)));
  return (
    <div ref={ref} className={cn("relative w-full", className)} style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={series.map((s) => s.name).join(", ")} onMouseLeave={() => setHover(null)}>
          <defs>
            {series.map((s, si) => (
              <linearGradient key={si} id={`ag-${si}-${s.name.replace(/\W/g, "")}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={s.color ?? PALETTE[si]} stopOpacity={0.18} />
                <stop offset="100%" stopColor={s.color ?? PALETTE[si]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          {ticks.map((t, i) => (
            <g key={i}>
              <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="#eceae4" strokeDasharray={i === 0 ? undefined : "3 4"} />
              <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="fill-ink-400 text-[10.5px] tabular">
                {axisLabel(format, t)}
              </text>
            </g>
          ))}
          {labels.map((l, i) =>
            i % step === 0 ? (
              <text key={i} x={x(i)} y={height - 6} textAnchor="middle" className="fill-ink-400 text-[10.5px]">
                {l}
              </text>
            ) : null,
          )}
          {series.map((s, si) => {
            const c = s.color ?? PALETTE[si];
            const d = s.values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
            const area = `${d} L${x(s.values.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
            return (
              <g key={si}>
                <motion.path d={area} fill={`url(#ag-${si}-${s.name.replace(/\W/g, "")})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduce ? 0 : 0.8, delay: 0.3 }} />
                <motion.path d={d} fill="none" stroke={c} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduce ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }} />
              </g>
            );
          })}
          {labels.map((_, i) => (
            <rect key={i} x={x(i) - iw / labels.length / 2} y={pad.t} width={iw / Math.max(1, labels.length - 1)} height={ih} fill="transparent" onMouseEnter={() => setHover(i)} />
          ))}
          {hover !== null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="#a5abbd" strokeDasharray="3 3" />
              {series.map((s, si) => (
                <circle key={si} cx={x(hover)} cy={y(s.values[hover])} r={4} fill="#fff" stroke={s.color ?? PALETTE[si]} strokeWidth={2} />
              ))}
            </g>
          )}
        </svg>
      )}
      {hover !== null && w > 0 && (
        <div className="pointer-events-none absolute top-1 z-10 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs shadow-raised" style={{ left: Math.min(Math.max(0, x(hover) - 60), w - 140) }}>
          <div className="font-medium text-ink-900">{labels[hover]}</div>
          {series.map((s, si) => (
            <div key={si} className="flex items-center gap-1.5 text-ink-600">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color ?? PALETTE[si] }} />
              {s.name}: <span className="font-medium text-ink-900 tabular">{format(s.values[hover])}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BarChart({ labels, series, height = 220, format = (n) => String(n), stacked }: { labels: string[]; series: Series[]; height?: number; format?: (n: number) => string; stacked?: boolean }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 44, r: 8, t: 10, b: 26 };
  const totals = labels.map((_, i) => (stacked ? series.reduce((a, s) => a + s.values[i], 0) : Math.max(...series.map((s) => s.values[i]))));
  const max = niceMax(Math.max(...totals, 1));
  const iw = Math.max(0, w - pad.l - pad.r);
  const ih = height - pad.t - pad.b;
  const band = iw / labels.length;
  const bw = Math.min(28, band * 0.62);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const ticks = [0, 0.5, 1].map((f) => f * max);
  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={series.map((s) => s.name).join(", ")}>
          {ticks.map((t, i) => (
            <g key={i}>
              <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="#eceae4" strokeDasharray={i === 0 ? undefined : "3 4"} />
              <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="fill-ink-400 text-[10.5px] tabular">
                {axisLabel(format, t)}
              </text>
            </g>
          ))}
          {labels.map((l, i) => {
            const cx = pad.l + band * i + band / 2;
            let acc = 0;
            return (
              <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <rect x={cx - band / 2} y={pad.t} width={band} height={ih} fill={hover === i ? "rgba(20,33,61,0.03)" : "transparent"} />
                {series.map((s, si) => {
                  const v = s.values[i];
                  const sw = stacked ? bw : bw / series.length;
                  const bx = stacked ? cx - bw / 2 : cx - bw / 2 + si * sw;
                  const top = stacked ? y(acc + v) : y(v);
                  const h = stacked ? y(acc) - y(acc + v) : y(0) - y(v);
                  acc += v;
                  return (
                    <motion.rect
                      key={si}
                      x={bx}
                      width={Math.max(2, sw - (stacked ? 0 : 2))}
                      rx={3}
                      fill={s.color ?? PALETTE[si]}
                      initial={{ y: y(0), height: 0 }}
                      animate={{ y: top, height: Math.max(0, h) }}
                      transition={{ duration: reduce ? 0 : 0.7, delay: reduce ? 0 : i * 0.035, ease: [0.22, 1, 0.36, 1] }}
                    />
                  );
                })}
                <text x={cx} y={height - 6} textAnchor="middle" className="fill-ink-400 text-[10.5px]">
                  {l}
                </text>
              </g>
            );
          })}
        </svg>
      )}
      {hover !== null && w > 0 && (
        <div className="pointer-events-none absolute top-0 z-10 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs shadow-raised" style={{ left: Math.min(Math.max(0, pad.l + band * hover - 40), w - 150) }}>
          <div className="font-medium text-ink-900">{labels[hover]}</div>
          {series.map((s, si) => (
            <div key={si} className="flex items-center gap-1.5 text-ink-600">
              <span className="h-2 w-2 rounded-sm" style={{ background: s.color ?? PALETTE[si] }} />
              {s.name}: <span className="font-medium text-ink-900 tabular">{format(s.values[hover])}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Donut({ data, size = 140, thickness = 16, center }: { data: { label: string; value: number; color?: string }[]; size?: number; thickness?: number; center?: React.ReactNode }) {
  const reduce = useReducedMotion();
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className="relative inline-flex" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={data.map((d) => `${d.label} ${d.value}`).join(", ")}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef0f3" strokeWidth={thickness} />
        {data.map((d, i) => {
          const len = (d.value / total) * c;
          const el = (
            <motion.circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={d.color ?? PALETTE[i % PALETTE.length]}
              strokeWidth={thickness}
              strokeDasharray={`${Math.max(0, len - 2)} ${c}`}
              initial={{ strokeDashoffset: reduce ? -off : -off + len }}
              animate={{ strokeDashoffset: -off }}
              transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : i * 0.08, ease: [0.22, 1, 0.36, 1] }}
            />
          );
          off += len;
          return el;
        })}
      </svg>
      {center && <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{center}</div>}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; value?: string; color?: string }[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((it, i) => (
        <li key={i} className="flex items-center justify-between gap-3 text-[13px]">
          <span className="flex min-w-0 items-center gap-2 text-ink-600">
            <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: it.color ?? PALETTE[i % PALETTE.length] }} />
            <span className="truncate">{it.label}</span>
          </span>
          {it.value && <span className="font-medium text-ink-900 tabular">{it.value}</span>}
        </li>
      ))}
    </ul>
  );
}

export function Sparkline({ values, color = "#1d7a65", width = 96, height = 32 }: { values: number[]; color?: string; width?: number; height?: number }) {
  const reduce = useReducedMotion();
  const d = useMemo(() => {
    const max = Math.max(...values, 1);
    const min = Math.min(...values, 0);
    return values.map((v, i) => `${i ? "L" : "M"}${(i / Math.max(1, values.length - 1)) * width},${height - 2 - ((v - min) / (max - min || 1)) * (height - 4)}`).join(" ");
  }, [values, width, height]);
  return (
    <svg width={width} height={height} aria-hidden>
      <motion.path d={d} fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduce ? 0 : 1 }} />
    </svg>
  );
}

export function HBars({ items, format = (n) => String(n), color = "#1d7a65" }: { items: { label: string; value: number; hint?: string }[]; format?: (n: number) => string; color?: string }) {
  const reduce = useReducedMotion();
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="space-y-3">
      {items.map((it, i) => (
        <li key={i}>
          <div className="mb-1 flex items-baseline justify-between gap-2 text-[13px]">
            <span className="truncate text-ink-700">{it.label}</span>
            <span className="shrink-0 font-medium text-ink-900 tabular">
              {format(it.value)}
              {it.hint && <span className="ml-1 font-normal text-ink-400">{it.hint}</span>}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-ink-100">
            <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${(it.value / max) * 100}%` }} transition={{ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : i * 0.05, ease: [0.22, 1, 0.36, 1] }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Conversion funnel. */
export function Funnel({ steps, format = (n) => String(n) }: { steps: { label: string; value: number }[]; format?: (n: number) => string }) {
  const reduce = useReducedMotion();
  const max = steps[0]?.value || 1;
  return (
    <div className="space-y-2">
      {steps.map((s, i) => {
        const pct = (s.value / max) * 100;
        const conv = i ? Math.round((s.value / max) * 100) : 100;
        return (
          <div key={i} className="flex items-center gap-3">
            <div className="w-28 shrink-0 truncate text-[12.5px] text-ink-600 sm:w-36">{s.label}</div>
            <div className="relative h-7 flex-1 overflow-hidden rounded-md bg-ink-50">
              <motion.div className="h-full rounded-md" style={{ background: `linear-gradient(90deg, #0f5c4d, #3f9580)`, opacity: 1 - i * 0.12 }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : i * 0.1 }} />
              <span className={`absolute inset-y-0 left-2.5 flex items-center text-xs font-semibold tabular ${pct < 12 ? "text-ink-700" : "text-white drop-shadow-sm"}`}>{format(s.value)}</span>
            </div>
            <div className="w-10 shrink-0 text-right text-xs text-ink-500 tabular" title="% of first step">{i ? `${conv}%` : ""}</div>
          </div>
        );
      })}
    </div>
  );
}
