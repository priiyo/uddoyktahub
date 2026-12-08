"use client";
import { motion } from "motion/react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress";
import { SimNotice } from "@/components/ui/demo";
import { cn } from "@/lib/utils";

const AREAS = [
  { k: "digital", en: "Digital presence", bn: "ডিজিটাল উপস্থিতি", qs: [{ en: "Has a Facebook page or website", bn: "ফেসবুক পেজ বা ওয়েবসাইট আছে" }, { en: "Accepts mobile financial service payments", bn: "মোবাইল আর্থিক সেবায় পেমেন্ট নেয়" }, { en: "Lists products online", bn: "অনলাইনে পণ্য তালিকাভুক্ত" }] },
  { k: "finance", en: "Finance & records", bn: "অর্থ ও হিসাব", qs: [{ en: "Keeps monthly books", bn: "মাসিক হিসাব রাখে" }, { en: "Has a business bank account", bn: "ব্যবসায়িক ব্যাংক হিসাব আছে" }, { en: "Files VAT/tax returns", bn: "ভ্যাট/কর রিটার্ন দাখিল করে" }] },
  { k: "compliance", en: "Licences & compliance", bn: "লাইসেন্স ও সম্মতি", qs: [{ en: "Trade licence is current", bn: "ট্রেড লাইসেন্স হালনাগাদ" }, { en: "Product certification (e.g. BSTI) where needed", bn: "প্রয়োজনে পণ্য সনদ (যেমন BSTI)" }, { en: "Written supplier agreements", bn: "লিখিত সরবরাহকারী চুক্তি" }] },
  { k: "market", en: "Market & growth", bn: "বাজার ও প্রবৃদ্ধি", qs: [{ en: "Knows top 3 customer segments", bn: "শীর্ষ ৩ গ্রাহক শ্রেণি জানে" }, { en: "Tracks repeat customers", bn: "পুনরাবৃত্ত গ্রাহক ট্র্যাক করে" }, { en: "Has a 12-month growth target", bn: "১২ মাসের প্রবৃদ্ধি লক্ষ্য আছে" }] },
];

/** B-09 SME readiness self-assessment (FR-BIZ-009). Scoring weights are a working assumption. */
export default function SmeReadiness() {
  const { tx, L, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const w = st.studios.find((x) => x.ownerId === user?.id);
  if (!w) return null;
  const ans = w.readiness;
  const key = (a: string, i: number) => `sme_${a}_${i}`;
  const areaScore = (a: (typeof AREAS)[number]) => Math.round((a.qs.filter((_, i) => ans[key(a.k, i)]).length / a.qs.length) * 100);
  const total = Math.round(AREAS.reduce((s, a) => s + areaScore(a), 0) / AREAS.length);
  const toggle = (k: string) => st.patch("studios", w.id, { readiness: { ...ans, [k]: !ans[k] }, savedAt: new Date().toISOString() });
  return (
    <div>
      <PageHeader title={tx("SME readiness", "এসএমই প্রস্তুতি")} subtitle={tx("A quick self-check to find where support would help most.", "কোথায় সহায়তা সবচেয়ে কাজে লাগবে তা খুঁজতে দ্রুত স্ব-যাচাই।")} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[300px_1fr]">
        <Card className="flex h-fit flex-col items-center p-6 text-center lg:sticky lg:top-20"><ProgressRing value={total} size={130} stroke={11}><span className="text-[28px] font-semibold tabular">{num(total)}</span></ProgressRing><p className="mt-3 font-semibold">{total >= 75 ? tx("Growth-ready", "প্রবৃদ্ধির জন্য প্রস্তুত") : total >= 45 ? tx("Building foundations", "ভিত্তি গড়ছে") : tx("Early stage", "প্রাথমিক পর্যায়")}</p>
          <div className="mt-4 w-full space-y-2">{AREAS.map((a) => <div key={a.k} className="text-left text-[12.5px]"><div className="flex justify-between"><span>{L(a)}</span><span className="tabular">{num(areaScore(a))}%</span></div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-100"><motion.div className="h-full rounded-full bg-brand-600" animate={{ width: `${areaScore(a)}%` }} /></div></div>)}</div>
        </Card>
        <div className="space-y-4">
          {AREAS.map((a) => (
            <Card key={a.k} className="p-5"><p className="mb-3 font-semibold text-ink-900">{L(a)}</p>
              <div className="space-y-2">{a.qs.map((q, i) => { const on = !!ans[key(a.k, i)]; return <motion.button key={i} whileTap={{ scale: 0.99 }} onClick={() => toggle(key(a.k, i))} aria-pressed={on} className={cn("flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-[13.5px] transition-colors", on ? "border-brand-500 bg-brand-50 text-brand-900" : "border-line hover:bg-ink-50")}><span className={cn("flex h-5 w-5 items-center justify-center rounded-full border text-[11px]", on ? "border-brand-600 bg-brand-600 text-white" : "border-line-strong")}>{on ? "✓" : ""}</span>{L(q)}</motion.button>; })}</div>
            </Card>
          ))}
          <SimNotice tone="info">{tx("Questions and equal weighting are a prototype working assumption; the SRS does not define the SME readiness model.", "প্রশ্ন ও সমান ওজন প্রোটোটাইপের কার্যকর অনুমান; SRS এসএমই প্রস্তুতি মডেল নির্ধারণ করে না।")}</SimNotice>
        </div>
      </div>
    </div>
  );
}
