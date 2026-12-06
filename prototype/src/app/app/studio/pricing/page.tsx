"use client";
import { motion } from "motion/react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { saveStudio } from "@/services/studio";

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
          { k: tx("Materials & costs", "উপকরণ ও খরচ"), v: p.cost, c: "#9aa3b2" },
          { k: tx("Your time", "আপনার সময়"), v: labour, c: "#2563a8" },
          { k: tx("Platform fee (DEMO)", "প্ল্যাটফর্ম ফি (DEMO)"), v: fee, c: "#e8a33d" },
          { k: tx("Profit", "মুনাফা"), v: Math.max(0, profit), c: "#16794a" },
        ];
        const total = parts.reduce((a, x) => a + x.v, 0) || 1;
        const set = (k: keyof typeof p, v: number) => saveStudio(w.id, (x) => ({ pricing: { ...x.pricing, [k]: v } }));
        return (
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="space-y-5 p-5">
              <h1 className="text-[18px] font-semibold text-ink-900">{tx("Pricing calculator", "দাম নির্ধারণ ক্যালকুলেটর")}</h1>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={tx("Direct cost per unit (BDT)", "প্রতি ইউনিটে সরাসরি খরচ (টাকা)")}><Input inputMode="numeric" value={p.cost} onChange={(e) => set("cost", Number(e.target.value) || 0)} /></Field>
                <Field label={tx("Your hours per unit", "প্রতি ইউনিটে আপনার ঘণ্টা")} hint={tx(`valued at ৳${HOURLY}/hour (assumption)`, `৳${num(HOURLY)}/ঘণ্টা ধরে (অনুমান)`)}><Input inputMode="decimal" value={p.hours} onChange={(e) => set("hours", Number(e.target.value) || 0)} /></Field>
                <Field label={tx("Competitor price (BDT)", "প্রতিযোগীর দাম (টাকা)")}><Input inputMode="numeric" value={p.competitor} onChange={(e) => set("competitor", Number(e.target.value) || 0)} /></Field>
                <div />
              </div>
              <Field label={`${tx("Margin", "মুনাফার হার")}: ${pct(p.margin)}`} htmlFor="mg"><input id="mg" type="range" min={0} max={150} step={5} value={p.margin} onChange={(e) => set("margin", Number(e.target.value))} className="w-full accent-[#0f5c4d]" /></Field>
              <SimNotice tone="info">{tx(`Platform commission ${commission}% comes from configuration. FS proposes 8–12% (10% blended); the rate is not yet approved. VAT treatment is not modelled here.`, `প্ল্যাটফর্ম কমিশন ${num(commission)}% কনফিগারেশন থেকে আসে। FS ৮–১২% (গড় ১০%) প্রস্তাব করে; হার এখনো অনুমোদিত নয়। এখানে ভ্যাট হিসাব নেই।`)}</SimNotice>
            </Card>
            <Card className="p-5">
              <p className="text-[13px] text-ink-500">{tx("Suggested price", "প্রস্তাবিত দাম")}</p>
              <motion.p key={price} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-[40px] leading-tight font-semibold tracking-[-0.02em] text-ink-900 tabular">{bdt(price)}</motion.p>
              <p className={`text-[13px] font-medium ${vsComp > 15 ? "text-warning-600" : vsComp < -15 ? "text-info-600" : "text-success-600"}`}>{p.competitor ? (vsComp >= 0 ? tx(`${vsComp}% above competitor`, `প্রতিযোগীর চেয়ে ${num(vsComp)}% বেশি`) : tx(`${-vsComp}% below competitor`, `প্রতিযোগীর চেয়ে ${num(-vsComp)}% কম`)) : ""}</p>
              <div className="mt-6 flex h-4 overflow-hidden rounded-full" role="img" aria-label={tx("Price breakdown", "দামের ভাঙন")}>
                {parts.map((x) => <motion.div key={x.k} style={{ background: x.c }} animate={{ width: `${(x.v / total) * 100}%` }} transition={{ type: "spring", stiffness: 200, damping: 30 }} />)}
              </div>
              <ul className="mt-4 space-y-2">{parts.map((x) => <li key={x.k} className="flex items-center gap-2 text-[13px]"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: x.c }} /><span className="flex-1 text-ink-600">{x.k}</span><span className="font-medium tabular">{bdt(x.v)}</span></li>)}</ul>
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-[13px]"><div><p className="text-ink-500">{tx("You receive after fee", "ফি বাদে আপনি পাবেন")}</p><p className="text-[18px] font-semibold tabular">{bdt(net)}</p></div><div><p className="text-ink-500">{tx("Profit per unit", "প্রতি ইউনিটে মুনাফা")}</p><p className={`text-[18px] font-semibold tabular ${profit < 0 ? "text-danger-600" : "text-success-600"}`}>{bdt(profit)}</p></div></div>
              {profit < 0 && <p className="mt-3 rounded-md bg-danger-50 px-3 py-2 text-[12.5px] text-danger-700">{tx("You lose money on each unit at this margin.", "এই হারে প্রতি ইউনিটে লোকসান।")}</p>}
            </Card>
          </div>
        );
      }}
    </StudioShell>
  );
}
