"use client";
import Link from "next/link";
import { ArrowRight, Award, BadgeCheck, FileText, GraduationCap, Plus, Store, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession, useOrgName } from "@/hooks/use-session";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { StatusBadge } from "@/components/shared/status";
import { Funnel, HBars } from "@/components/charts";
import { EmptyState } from "@/components/ui/empty";
import { programmeMetrics } from "@/services/outcomes";

/** D03 Institution / Programme dashboard: programme setup, cohorts, beneficiaries, budgets (C), performance. */
export default function InstitutionHome() {
  const { tx, L, num, bdt, pct, date } = useI18n();
  const { org } = useSession();
  const orgName = useOrgName();
  const st = useApp();
  const progs = st.programmes.filter((p) => p.orgId === org?.id);
  const m = programmeMetrics(st, progs.map((p) => p.id));
  const target = progs.reduce((a, p) => a + p.target, 0);
  return (
    <div>
      <DashHeader id="D03" title={orgName(org?.id)} subtitle={tx("Programmes you fund or run, and what they are producing.", "আপনার অর্থায়িত বা পরিচালিত কর্মসূচি এবং সেগুলোর ফলাফল।")}
        actions={<><Link href="/app/institution/reports"><Button variant="secondary"><FileText className="h-4 w-4" />{tx("Sponsor report", "স্পনসর রিপোর্ট")}</Button></Link><Link href="/app/institution/programmes?new=1"><Button><Plus className="h-4 w-4" />{tx("New programme", "নতুন কর্মসূচি")}</Button></Link></>} />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Beneficiaries enrolled", "নিবন্ধিত উপকারভোগী")} value={m.enrolled} format={num} hint={tx(`target ${target}`, `লক্ষ্য ${num(target)}`)} icon={<Users />} />
        <StatCard label={tx("Certified", "সনদপ্রাপ্ত")} value={m.certified} format={num} icon={<Award />} tone="#2563a8" />
        <StatCard label={tx("Selling on marketplace", "মার্কেটপ্লেসে বিক্রি করছেন")} value={m.listed} format={num} icon={<Store />} tone="#9a5b00" />
        <StatCard label={tx("First verified sale", "প্রথম যাচাইকৃত বিক্রি")} value={m.firstTxn} format={num} hint={tx("Success KPI", "সাফল্যের KPI")} icon={<BadgeCheck />} tone="#16794a" />
      </Stagger>
      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-3">
          <p className="text-[14px] font-semibold text-ink-900">{tx("Outcome funnel", "ফলাফল ফানেল")}</p>
          <p className="mb-4 text-[12.5px] text-ink-500">{tx("From enrolment to a verified first transaction (PSP-confirmed order).", "নিবন্ধন থেকে যাচাইকৃত প্রথম লেনদেন (PSP-নিশ্চিত অর্ডার) পর্যন্ত।")}</p>
          <Funnel format={num} steps={[{ label: tx("Enrolled", "নিবন্ধিত"), value: m.enrolled }, { label: tx("Completed course", "কোর্স সম্পন্ন"), value: m.completed }, { label: tx("Certified", "সনদপ্রাপ্ত"), value: m.certified }, { label: tx("Published a listing", "লিস্টিং প্রকাশ"), value: m.listed }, { label: tx("First verified sale", "প্রথম যাচাইকৃত বিক্রি"), value: m.firstTxn }]} />
        </Card>
        <Card className="p-5 lg:col-span-2">
          <p className="mb-3 text-[14px] font-semibold text-ink-900">{tx("Beneficiaries by district", "জেলাভিত্তিক উপকারভোগী")}</p>
          <HBars format={num} items={Object.entries(m.byDistrict).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: k, value: v }))} />
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-[12.5px]"><div><p className="text-ink-500">{tx("Avg progress", "গড় অগ্রগতি")}</p><p className="text-[18px] font-semibold tabular">{pct(m.progress)}</p></div><div><p className="text-ink-500">{tx("Avg attendance", "গড় উপস্থিতি")}</p><p className="text-[18px] font-semibold tabular">{pct(m.attendance)}</p></div></div>
        </Card>
      </div>
      <Card className="mt-5">
        <CardHeader title={tx("Programmes", "কর্মসূচি")} action={<Link href="/app/institution/programmes" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("Manage", "পরিচালনা")}</Link>} />
        {progs.length === 0 ? <EmptyState kind="growth" title={tx("No programmes yet", "এখনো কোনো কর্মসূচি নেই")} /> : (
          <ul className="divide-y divide-line">
            {progs.map((p) => {
              const pm = programmeMetrics(st, [p.id]);
              return (
                <li key={p.id} className="grid gap-3 px-5 py-4 md:grid-cols-[1.4fr_1fr_1fr_auto] md:items-center">
                  <div><p className="font-medium text-ink-900">{L(p.name)}</p><p className="text-[12.5px] text-ink-500">{date(p.startDate)} – {date(p.endDate)} · {p.districts.join(", ")}</p></div>
                  <div><p className="text-[11.5px] text-ink-500">{tx("Beneficiaries vs target", "উপকারভোগী বনাম লক্ষ্য")}</p><ProgressBar value={(pm.enrolled / p.target) * 100} size="sm" label={tx("Target", "লক্ষ্য")} /><p className="text-[11.5px] tabular">{num(pm.enrolled)}/{num(p.target)}</p></div>
                  <div><p className="text-[11.5px] text-ink-500">{tx("Budget used (sample)", "বাজেট ব্যবহৃত (নমুনা)")}</p><ProgressBar value={(p.spent / p.budget) * 100} size="sm" tone="gold" label={tx("Budget", "বাজেট")} /><p className="text-[11.5px] tabular">{bdt(p.spent)} / {bdt(p.budget)}</p></div>
                  <div className="flex items-center gap-2"><StatusBadge status={p.status} /><Link href={`/app/institution/programmes?open=${p.id}`} aria-label={tx("Open programme", "কর্মসূচি খুলুন")}><ArrowRight className="h-4 w-4 text-ink-400" /></Link></div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <PlaceholderPanel status="C" title={tx("Budget tracking", "বাজেট ট্র্যাকিং")} note={tx("Budget and spend figures are static sample values. Budget management is UI-only (App F 'budgets' = C); no SRS FR defines it.", "বাজেট ও খরচ স্থির নমুনা মান। বাজেট ব্যবস্থাপনা শুধু UI (App F 'budgets' = C); SRS-এ কোনো FR নেই।")} />
        <Card className="flex items-center gap-4 p-5"><GraduationCap className="h-8 w-8 text-brand-600" /><div className="flex-1"><p className="font-semibold text-ink-900">{tx("Invite beneficiaries in bulk", "একসঙ্গে উপকারভোগী আমন্ত্রণ")}</p><p className="text-[12.5px] text-ink-500">{tx("Upload a CSV or add learners to a cohort.", "CSV আপলোড করুন বা ব্যাচে শিক্ষার্থী যোগ করুন।")}</p></div><Link href={`/app/institution/cohorts/${m.cohorts[0]?.id ?? ""}/learners`}><Button size="sm" variant="secondary">{tx("Open", "খুলুন")}</Button></Link></Card>
      </div>
    </div>
  );
}
