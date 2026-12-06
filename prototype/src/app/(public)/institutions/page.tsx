"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { BadgeCheck, BarChart3, Building2, FileSpreadsheet, GraduationCap, Rocket, ShieldCheck, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { SimNotice } from "@/components/ui/demo";
import { isPaidOrder } from "@/services/metrics";

/** Institutions & sponsors landing (P-02 companion; SRS §2.3 Institution admin, FR-LMS-004, FR-LMS-014/015). Outcome figures are live DEMO counts. */
export default function Institutions() {
  const { tx, L, num, bdt } = useI18n();
  const st = useApp();
  const learners = st.enrollments.length;
  const certs = st.certificates.length;
  const studios = st.studios.length;
  const earners = new Set(st.orders.filter((o) => isPaidOrder(o.status)).map((o) => o.sellerId)).size;
  const steps = [
    { icon: <Building2 className="h-5 w-5" />, t: tx("Fund a cohort", "একটি ব্যাচে অর্থায়ন"), d: tx("Pick a programme, set eligibility, capacity and districts.", "কর্মসূচি বাছুন, যোগ্যতা, আসন ও জেলা ঠিক করুন।") },
    { icon: <GraduationCap className="h-5 w-5" />, t: tx("Train with a capstone", "ক্যাপস্টোনসহ প্রশিক্ষণ"), d: tx("Blended learning, attendance and a capstone that produces a real offer.", "ব্লেন্ডেড শেখা, উপস্থিতি এবং বাস্তব অফার তৈরির ক্যাপস্টোন।") },
    { icon: <Rocket className="h-5 w-5" />, t: tx("Launch on the marketplace", "মার্কেটপ্লেসে চালু"), d: tx("Graduates verify, list a moderated offer and take orders.", "স্নাতকরা যাচাই হয়ে মডারেটেড অফার লিস্ট করেন ও অর্ডার নেন।") },
    { icon: <BarChart3 className="h-5 w-5" />, t: tx("See verified outcomes", "যাচাইকৃত ফলাফল দেখুন"), d: tx("Your report counts first verified transactions, not just completions.", "আপনার রিপোর্ট শুধু সমাপ্তি নয়, প্রথম যাচাইকৃত লেনদেন গণনা করে।") },
  ];
  return (
    <div>
      <section className="relative overflow-hidden bg-ink-900 px-4 py-16 text-white sm:px-6 sm:py-20">
        <div aria-hidden className="pointer-events-none absolute -top-32 -right-24 h-96 w-96 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="relative mx-auto max-w-5xl">
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[12.5px] font-semibold tracking-[0.1em] text-gold-300 uppercase">{tx("For institutions & sponsors", "প্রতিষ্ঠান ও স্পনসরদের জন্য")}</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mt-3 max-w-3xl text-[32px] leading-tight font-semibold tracking-tight sm:text-[44px]">{tx("Fund entrepreneurs. Report income, not just certificates.", "উদ্যোক্তাদের অর্থায়ন করুন। শুধু সনদ নয়, আয়ের রিপোর্ট দিন।")}</motion.h1>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-4 max-w-2xl text-[16px] text-white/70">{tx("Universities, NGOs, development partners and corporates sponsor cohorts that move from learning to a first verified sale.", "বিশ্ববিদ্যালয়, এনজিও, উন্নয়ন সহযোগী ও কর্পোরেট এমন ব্যাচ স্পনসর করে যা শেখা থেকে প্রথম যাচাইকৃত বিক্রিতে পৌঁছায়।")}</motion.p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/contact?topic=institution"><Button size="lg" className="bg-gold-500 text-ink-900 hover:bg-gold-400">{tx("Plan a cohort with us", "আমাদের সাথে ব্যাচ পরিকল্পনা")}</Button></Link>
            <Link href="/login"><Button size="lg" variant="secondary" className="border-white/20 bg-white/10 text-white hover:bg-white/20">{tx("Try the institution demo", "প্রতিষ্ঠানের ডেমো দেখুন")}</Button></Link>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <h2 className="text-[24px] font-semibold tracking-tight text-ink-900">{tx("How a sponsored cohort works", "স্পনসরকৃত ব্যাচ কীভাবে কাজ করে")}</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-4">{steps.map((s, i) => (
          <motion.li key={i} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }} className="rounded-xl border border-line bg-surface p-5 shadow-card">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">{s.icon}</span>
            <p className="mt-3 text-[12px] font-semibold text-ink-400">{tx(`Step ${i + 1}`, `ধাপ ${num(i + 1)}`)}</p>
            <p className="font-semibold text-ink-900">{s.t}</p>
            <p className="mt-1 text-[13px] text-ink-600">{s.d}</p>
          </motion.li>))}</ol>
      </section>
      <section className="bg-ink-50 px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-[24px] font-semibold tracking-tight text-ink-900">{tx("Outcomes in this demo", "এই ডেমোর ফলাফল")}</h2><span className="rounded bg-gold-100 px-2 py-0.5 text-[11px] font-bold text-gold-700">DEMO</span></div>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">{[[tx("Enrolments", "ভর্তি"), learners], [tx("Certificates", "সনদ"), certs], [tx("Business workspaces", "বিজনেস ওয়ার্কস্পেস"), studios], [tx("Sellers with a paid order", "পরিশোধিত অর্ডারসহ বিক্রেতা"), earners]].map(([l, v]) => (
            <div key={l as string} className="rounded-xl border border-line bg-surface p-5"><p className="text-[30px] font-semibold tracking-tight text-ink-900 tabular">{num(v as number)}</p><p className="text-[13px] text-ink-500">{l}</p></div>))}</div>
          <SimNotice className="mt-4">{tx("Counted live from sample data in this browser. These are not real programme results.", "এই ব্রাউজারের নমুনা ডেটা থেকে সরাসরি গণনা। এগুলো আসল কর্মসূচির ফলাফল নয়।")}</SimNotice>
          <div className="mt-8 grid gap-3 md:grid-cols-2">{st.programmes.filter((p) => p.status === "active").map((p) => (
            <div key={p.id} className="rounded-xl border border-line bg-surface p-5"><p className="text-[12px] font-medium text-brand-700">{L(p.sponsor)}</p><p className="font-semibold text-ink-900">{L(p.name)}</p><p className="mt-1 text-[13px] text-ink-500">{tx(`${p.target} learners · ${p.districts.join(", ")}`, `${num(p.target)} জন শিক্ষার্থী · ${p.districts.join(", ")}`)}</p></div>))}</div>
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <h2 className="text-[24px] font-semibold tracking-tight text-ink-900">{tx("What your team gets", "আপনার টিম যা পায়")}</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">{[
          [<Users key="u" className="h-5 w-5" />, tx("Cohort dashboard", "ব্যাচ ড্যাশবোর্ড"), tx("Enrolment, attendance, progress, capstones and launches in one place.", "ভর্তি, উপস্থিতি, অগ্রগতি, ক্যাপস্টোন ও চালু এক জায়গায়।")],
          [<FileSpreadsheet key="f" className="h-5 w-5" />, tx("Reports and exports", "রিপোর্ট ও রপ্তানি"), tx("Masked exports, limited to your own participants.", "আড়াল করা রপ্তানি, শুধু আপনার অংশগ্রহণকারীদের।")],
          [<ShieldCheck key="s" className="h-5 w-5" />, tx("Privacy by default", "ডিফল্টভাবে গোপনীয়তা"), tx("You never see another institution's learners or contracts.", "আপনি অন্য প্রতিষ্ঠানের শিক্ষার্থী বা চুক্তি দেখেন না।")],
        ].map(([i, t, d]) => <div key={t as string} className="rounded-xl border border-line bg-surface p-5"><span className="text-brand-700">{i}</span><p className="mt-2 font-semibold text-ink-900">{t}</p><p className="mt-1 text-[13px] text-ink-600">{d}</p></div>)}</div>
        <div className="mt-8 flex flex-col gap-4 rounded-xl border border-gold-200 bg-gold-50 p-6 sm:flex-row sm:items-center">
          <BadgeCheck className="h-8 w-8 shrink-0 text-gold-700" />
          <p className="flex-1 text-[14px] text-ink-700">{tx(`Sample cohort pricing from the Feasibility Study: ${bdt(300000)} to ${bdt(1500000)} per cohort. A projection, not a quote; pricing is not approved.`, `ফিজিবিলিটি স্টাডির নমুনা ব্যাচ মূল্য: প্রতি ব্যাচ ${bdt(300000)} থেকে ${bdt(1500000)}। এটি প্রক্ষেপণ, কোটেশন নয়; মূল্য অনুমোদিত নয়।`)}</p>
          <Link href="/contact?topic=institution"><Button>{tx("Talk to us", "যোগাযোগ করুন")}</Button></Link>
        </div>
      </section>
    </div>
  );
}
