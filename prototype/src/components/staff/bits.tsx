"use client";
import { motion, useReducedMotion } from "motion/react";
import { EASE } from "@/components/ent/kit";

/** Labelled horizontal bars on a light panel. */
export function Bars({ items, color = "#1d7340", format = String }: { items: { label: string; value: number }[]; color?: string; format?: (n: number) => string }) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-2.5">
      {items.map((it, i) => (
        <li key={it.label} className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-3 text-[12.5px]">
          <span className="truncate text-ink-600">{it.label}</span>
          <span className="h-2 rounded-full bg-ink-100"><motion.span initial={reduce ? false : { width: 0 }} whileInView={{ width: `${Math.max(4, (it.value / max) * 100)}%` }} viewport={{ once: true }} transition={{ delay: i * 0.06, duration: 0.7, ease: EASE }} className="block h-full rounded-full" style={{ background: color }} /></span>
          <b className="w-8 text-right font-semibold tabular text-ink-900">{format(it.value)}</b>
        </li>
      ))}
    </ul>
  );
}

/** One stacked bar with a legend underneath. */
export function Stack({ items, format = String }: { items: { label: string; value: number; color: string }[]; format?: (n: number) => string }) {
  const reduce = useReducedMotion();
  const total = Math.max(1, items.reduce((a, b) => a + b.value, 0));
  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full bg-ink-100">
        {items.map((it, i) => <motion.span key={it.label} initial={reduce ? false : { width: 0 }} whileInView={{ width: `${(it.value / total) * 100}%` }} viewport={{ once: true }} transition={{ delay: i * 0.08, duration: 0.7, ease: EASE }} className="h-full border-r-2 border-white last:border-r-0" style={{ background: it.color }} />)}
      </div>
      <ul className="mt-3 space-y-1.5">
        {items.map((it) => <li key={it.label} className="flex items-center gap-2 text-[12.5px]"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: it.color }} /><span className="flex-1 truncate text-ink-600">{it.label}</span><b className="font-semibold tabular text-ink-900">{format(it.value)}</b></li>)}
      </ul>
    </div>
  );
}

/** Small bar chart for the dark hero. */
export function HeroBars({ title, labels, values, right, format = String }: { title: React.ReactNode; labels: string[]; values: number[]; right?: React.ReactNode; format?: (n: number) => string }) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...values);
  return (
    <div className="ml-auto max-w-[400px] rounded-2xl border border-white/10 bg-white/[0.05] p-4">
      <div className="flex items-center justify-between gap-2"><p className="text-[11.5px] text-white/55">{title}</p>{right}</div>
      <div className="mt-3 flex items-end gap-2">
        {values.map((v, i) => (
          <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <span className="text-[10px] text-white/60 tabular">{v ? format(v) : ""}</span>
            <div className="flex h-16 w-full max-w-[26px] items-end"><motion.div initial={reduce ? false : { height: 0 }} animate={{ height: `${Math.max(5, (v / max) * 100)}%` }} transition={{ delay: 0.3 + i * 0.07, duration: 0.7, ease: EASE }} className={`w-full rounded-md ${i === values.length - 1 ? "bg-lime-300" : v ? "bg-mint-400/60" : "bg-white/15"}`} /></div>
            <span className="truncate text-[10px] text-white/45">{labels[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export const linkCls = "text-[12.5px] font-semibold text-brand-700 hover:underline";
