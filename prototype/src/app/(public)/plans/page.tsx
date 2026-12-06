"use client";
import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Building2, Check, Percent } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { PLANS, planPrice } from "@/data/plans";
import { cn } from "@/lib/utils";
import type { Subscription } from "@/data/types";

/** P-06 Public pricing (FR-SUB-001). Figures are sample values from the Feasibility Study ranges. */
export default function Plans() {
  const { tx, L, bdt, num } = useI18n();
  const signedIn = useApp((s) => !!s.session.userId);
  const commission = useApp((s) => s.config.commissionPct);
  const [cycle, setCycle] = useState<Subscription["cycle"]>("monthly");
  const [faq, setFaq] = useState<number | null>(0);
  const faqs = [
    [tx("Do you hold my money?", "আপনারা কি আমার টাকা রাখেন?"), tx("No. UddoyktaHub has no wallet or stored balance. Payments go through a licensed payment provider and an order is marked paid only after the provider confirms.", "না। উদ্যোক্তাহাবের কোনো ওয়ালেট বা জমা ব্যালান্স নেই। পেমেন্ট লাইসেন্সপ্রাপ্ত পেমেন্ট প্রোভাইডারের মাধ্যমে যায় এবং প্রোভাইডার নিশ্চিত করলেই অর্ডার পরিশোধিত হয়।")],
    [tx("What does selling cost?", "বিক্রিতে খরচ কত?"), tx(`A ${commission}% platform fee on paid orders (sample rate from the Feasibility Study's 8–12% range). Listing is free.`, `পরিশোধিত অর্ডারে ${num(commission)}% প্ল্যাটফর্ম ফি (সম্ভাব্যতা সমীক্ষার ৮–১২% সীমার নমুনা হার)। লিস্টিং ফ্রি।`)],
    [tx("Can I pay with bKash or Nagad?", "বিকাশ বা নগদে পরিশোধ করা যাবে?"), tx("The design supports mobile financial services, cards and bank transfer. Which providers go live is pending a decision.", "ডিজাইনে মোবাইল আর্থিক সেবা, কার্ড ও ব্যাংক ট্রান্সফার সমর্থিত। কোন প্রোভাইডার চালু হবে তা সিদ্ধান্তের অপেক্ষায়।")],
    [tx("Can I cancel anytime?", "যেকোনো সময় বাতিল করা যাবে?"), tx("Yes. You keep access until the end of the paid period.", "হ্যাঁ। পরিশোধিত মেয়াদের শেষ পর্যন্ত ব্যবহার করতে পারবেন।")],
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-[32px] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[40px]">{tx("Simple plans for every stage", "প্রতিটি ধাপের জন্য সহজ প্ল্যান")}</motion.h1>
        <p className="mx-auto mt-2 max-w-xl text-[15px] text-ink-600">{tx("Start free. Upgrade when you are selling regularly. Institutions sponsor cohorts on a contract.", "ফ্রিতে শুরু করুন। নিয়মিত বিক্রি শুরু হলে আপগ্রেড করুন। প্রতিষ্ঠান চুক্তিতে ব্যাচ স্পনসর করে।")}</p>
        <div className="mt-5 flex justify-center"><Segmented id="pc" value={cycle} onChange={setCycle} options={[{ value: "monthly", label: tx("Monthly", "মাসিক") }, { value: "yearly", label: tx("Yearly · 2 months free", "বার্ষিক · ২ মাস ফ্রি") }]} /></div>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p, i) => (
          <motion.div key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className={cn("relative flex flex-col rounded-xl border bg-surface p-5 shadow-card", p.popular ? "border-brand-600 shadow-raised" : "border-line")}>
            {p.popular && <span className="absolute -top-2.5 left-5 rounded-full bg-brand-700 px-2 py-0.5 text-[11px] font-semibold text-white">{tx("Most popular", "সবচেয়ে জনপ্রিয়")}</span>}
            <p className="font-semibold text-ink-900">{L(p.name)}</p>
            <p className="mt-0.5 min-h-[36px] text-[12.5px] text-ink-500">{L(p.tagline)}</p>
            <p className="mt-3 text-[28px] font-semibold tracking-tight tabular">{bdt(planPrice(p.id, cycle))}<span className="text-[13px] font-normal text-ink-500">/{cycle === "yearly" ? tx("year", "বছর") : tx("month", "মাস")}</span></p>
            <ul className="mt-3 flex-1 space-y-1.5 text-[13px]">{p.features.map((f, k) => <li key={k} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />{L(f)}</li>)}</ul>
            <Link href={signedIn ? "/app/billing/subscription" : `/register?plan=${p.id}`} className="mt-4"><Button className="w-full" variant={p.popular ? "primary" : "secondary"}>{p.id === "free" ? tx("Start free", "ফ্রিতে শুরু") : tx(`Get ${p.name.en}`, `${p.name.bn} নিন`)}</Button></Link>
          </motion.div>
        ))}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="flex gap-4 rounded-xl border border-line bg-surface p-5"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gold-50 text-gold-700"><Percent className="h-5 w-5" /></span><div><p className="font-semibold text-ink-900">{tx(`Sellers: ${commission}% per paid order`, `বিক্রেতা: প্রতি পরিশোধিত অর্ডারে ${num(commission)}%`)}</p><p className="text-[13px] text-ink-600">{tx("No listing fee. The fee is taken only from orders confirmed by the payment provider.", "লিস্টিং ফি নেই। শুধু প্রোভাইডার-নিশ্চিত অর্ডার থেকেই ফি নেওয়া হয়।")}</p></div></div>
        <div className="flex gap-4 rounded-xl border border-line bg-surface p-5"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><Building2 className="h-5 w-5" /></span><div><p className="font-semibold text-ink-900">{tx("Institutions and sponsors", "প্রতিষ্ঠান ও স্পনসর")}</p><p className="text-[13px] text-ink-600">{tx("Sponsored cohorts from ৳3 lakh to ৳15 lakh per programme (sample range), with outcome reports.", "প্রতি কর্মসূচি ৳৩ লাখ থেকে ৳১৫ লাখ (নমুনা সীমা) স্পনসর ব্যাচ, ফলাফল রিপোর্টসহ।")}</p><Link href="/contact" className="mt-1 inline-block text-[13px] font-medium text-brand-700 hover:underline">{tx("Talk to us", "যোগাযোগ করুন")}</Link></div></div>
      </div>
      <div className="mx-auto mt-10 max-w-2xl">
        <h2 className="text-center text-[20px] font-semibold text-ink-900">{tx("Questions", "প্রশ্ন")}</h2>
        <div className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface">
          {faqs.map(([q, a], i) => (
            <div key={i}>
              <button className="flex w-full items-center justify-between px-5 py-3.5 text-left text-[14px] font-medium text-ink-900" aria-expanded={faq === i} onClick={() => setFaq(faq === i ? null : i)}>{q}<span className="text-ink-400">{faq === i ? "−" : "+"}</span></button>
              {faq === i && <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="px-5 pb-4 text-[13.5px] text-ink-600">{a}</motion.p>}
            </div>
          ))}
        </div>
        <SimNotice className="mt-5">{tx("Sample pricing for the prototype. Final prices, VAT treatment and providers need approval.", "প্রোটোটাইপের নমুনা মূল্য। চূড়ান্ত দাম, ভ্যাট ও প্রোভাইডার অনুমোদন সাপেক্ষ।")}</SimNotice>
      </div>
    </div>
  );
}
