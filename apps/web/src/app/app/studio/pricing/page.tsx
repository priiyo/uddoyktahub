"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { saveStudio } from "@/services/studio";

function Donut({ parts, total, children }: { parts: { k: string; v: number; c: string }[]; total: number; children: React.ReactNode }) {
  const R = 70, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="relative mx-auto h-[180px] w-[180px]">
      <svg viewBox="0 0 180 180" className="-rotate-90" aria-hidden>
        <circle cx="90" cy="90" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="20" />
        {parts.map((x) => { const len = (x.v / total) * C; const off = acc; acc += len; return <motion.circle key={x.k} cx="90" cy="90" r={R} fill="none" stroke={x.c} strokeWidth="20" strokeDasharray={`${Math.max(0, len - 2)} ${C}`} animate={{ strokeDashoffset: -off }} initial={false} transition={{ type: "spring", stiffness: 120, damping: 24 }} />; })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

/** Number field that keeps what the person is typing (so "1.5" can be entered) and only stores non-negative values. */
function NumInput({ value, onValue, decimal, id }: { value: number; onValue: (v: number) => void; decimal?: boolean; id?: string }) {
  const [raw, setRaw] = useState(String(value));
  useEffect(() => { if (Number(raw) !== value) setRaw(String(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const re = decimal ? /^\d*\.?\d*$/ : /^\d*$/;
  return <Input id={id} inputMode={decimal ? "decimal" : "numeric"} value={raw} onChange={(e) => { const t = e.target.value.trim(); if (!re.test(t)) return; setRaw(t); onValue(Number(t) || 0); }} onBlur={() => setRaw(String(value))} />;
}

const HOURLY = 150; // working assumption: owner's hourly labour value in BDT

/** B-05 Pricing calculator (FR-BIZ-004). Commission rate is read from configuration (FS: 8–12%, 10% blended; pending approval). */
export default function PricingPage() {
  const { tx, bdt, num, pct } = useI18n();
  const commission = useApp((s) => s.config.commissionPct);
  return (
    <StudioShell>
      {({ w }) => {
        const p = w.pricing;
        const labour = p.hours * HOURLY;
        const base = p.cost + labour;
        const price = Math.round((base * (1 + p.margin / 100)) / 10) * 10;
        const fee = Math.round((price * commission) / 100);
        const net = price - fee;
        const profit = net - base;
        const vsComp = p.competitor ? Math.round(((price - p.competitor) / p.competitor) * 100) : 0;
        const parts = [
          { k: tx("Materials & costs", "উপকরণ ও খরচ"), v: p.cost, c: "#8fa39a" },
          { k: tx("Your time", "আপনার সময়"), v: labour, c: "#5b8def" },
          { k: tx("Platform fee (DEMO)", "প্ল্যাটফর্ম ফি (DEMO)"), v: fee, c: "#e8a33d" },
          { k: tx("Profit", "মুনাফা"), v: Math.max(0, profit), c: "#c8f169" },
        ];
        const total = parts.reduce((a, x) => a + x.v, 0) || 1;
        const set = (k: keyof typeof p, v: number) => saveStudio(w.id, (x) => ({ pricing: { ...x.pricing, [k]: v } }));
        return (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card className="space-y-5 p-5">
              <h1 className="text-[18px] font-semibold text-ink-900">{tx("Pricing calculator", "দাম নির্ধারণ ক্যালকুলেটর")}</h1>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label={tx("Direct cost per unit (BDT)", "প্রতি ইউনিটে সরাসরি খরচ (টাকা)")}><NumInput value={p.cost} onValue={(v) => set("cost", v)} /></Field>
                <Field label={tx("Your hours per unit", "প্রতি ইউনিটে আপনার ঘণ্টা")} hint={tx(`valued at ৳${HOURLY}/hour (assumption)`, `৳${num(HOURLY)}/ঘণ্টা ধরে (অনুমান)`)}><NumInput decimal value={p.hours} onValue={(v) => set("hours", v)} /></Field>
                <Field label={tx("Competitor price (BDT)", "প্রতিযোগীর দাম (টাকা)")}><NumInput value={p.competitor} onValue={(v) => set("competitor", v)} /></Field>
                <div />
              </div>
              <Field label={`${tx("Margin", "মুনাফার হার")}: ${pct(p.margin)}`} htmlFor="mg"><input id="mg" type="range" min={0} max={150} step={5} value={p.margin} onChange={(e) => set("margin", Number(e.target.value))} className="w-full accent-[#0f5c4d]" /></Field>
              <SimNotice tone="info">{tx(`Platform commission ${commission}% comes from configuration. FS proposes 8–12% (10% blended); the rate is not yet approved. VAT treatment is not modelled here.`, `প্ল্যাটফর্ম কমিশন ${num(commission)}% কনফিগারেশন থেকে আসে। FS ৮–১২% (গড় ১০%) প্রস্তাব করে; হার এখনো অনুমোদিত নয়। এখানে ভ্যাট হিসাব নেই।`)}</SimNotice>
            </Card>
            <div className="relative overflow-hidden rounded-[22px] bg-night-900 p-6 text-white">
              <div className="spot-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
              <div className="relative grid grid-cols-1 gap-6 sm:grid-cols-[180px_1fr] sm:items-center">
                <Donut parts={parts} total={total}>
                  <p className="text-[11px] text-white/50">{tx("Price", "দাম")}</p>
                  <motion.p key={price} initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-[24px] leading-none font-semibold text-lime-300 tabular">{bdt(price)}</motion.p>
                </Donut>
                <ul className="space-y-2.5">{parts.map((x) => <li key={x.k} className="flex items-center gap-2.5 text-[13px]"><span className="h-3 w-3 rounded-full" style={{ background: x.c }} /><span className="flex-1 text-white/70">{x.k}</span><span className="font-semibold tabular">{bdt(x.v)}</span></li>)}</ul>
              </div>
              {p.competitor > 0 && (
                <div className="relative mt-7">
                  <div className="mb-2 flex justify-between text-[11px] text-white/45"><span>{tx("Cheaper", "সস্তা")}</span><span>{tx("Competitor", "প্রতিযোগী")} {bdt(p.competitor)}</span><span>{tx("Pricier", "দামি")}</span></div>
                  <div className="relative h-2.5 rounded-full bg-[linear-gradient(90deg,#3fd1a1,#c8f169_45%,#c8f169_55%,#f5a35b)]">
                    <span className="absolute top-1/2 left-1/2 h-5 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-white/60" />
                    <motion.span className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-night-900 shadow-lg" animate={{ left: `${Math.max(2, Math.min(98, 50 + vsComp * 1.2))}%` }} transition={{ type: "spring", stiffness: 160, damping: 22 }} />
                  </div>
                  <p className={`mt-2.5 text-center text-[13px] font-semibold ${vsComp > 15 ? "text-[#f5a35b]" : vsComp < -15 ? "text-mint-400" : "text-lime-300"}`}>{vsComp >= 0 ? tx(`${vsComp}% above competitor`, `প্রতিযোগীর চেয়ে ${num(vsComp)}% বেশি`) : tx(`${-vsComp}% below competitor`, `প্রতিযোগীর চেয়ে ${num(-vsComp)}% কম`)}</p>
                </div>
              )}
              <div className="relative mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/[0.06] p-3.5 ring-1 ring-white/10"><p className="text-[11.5px] text-white/50">{tx("You receive after fee", "ফি বাদে আপনি পাবেন")}</p><p className="text-[20px] font-semibold tabular">{bdt(net)}</p></div>
                <div className="rounded-2xl bg-white/[0.06] p-3.5 ring-1 ring-white/10"><p className="text-[11.5px] text-white/50">{tx("Profit per unit", "প্রতি ইউনিটে মুনাফা")}</p><p className={`text-[20px] font-semibold tabular ${profit < 0 ? "text-[#f97066]" : "text-lime-300"}`}>{bdt(profit)}</p></div>
              </div>
              {profit < 0 && <p className="relative mt-3 rounded-xl bg-[#f97066]/15 px-3 py-2 text-[12.5px] text-[#ffb4ab]">{tx("You lose money on each unit at this margin.", "এই হারে প্রতি ইউনিটে লোকসান।")}</p>}
            </div>
          </div>
        );
      }}
    </StudioShell>
  );
}
