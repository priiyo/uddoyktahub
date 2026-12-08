"use client";
import { BadgeCheck, Banknote, GraduationCap, Store, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { AreaChart, Donut, Funnel, Legend } from "@/components/charts";
import { SimNotice } from "@/components/ui/demo";
import { platformKpis, FS_Y1 } from "@/services/metrics";
import { programmeMetrics } from "@/services/outcomes";

/** D15 Analytics & Impact: revenue, employment (C), participation, outcomes, KPIs (FR-ANL-001…004). */
export default function ImpactDashboard() {
  const { tx, num, bdt, date } = useI18n();
  const { role, org } = useSession();
  const st = useApp();
  const k = platformKpis(st);
  const scoped = role === "INS";
  const om = programmeMetrics(st, scoped ? st.programmes.filter((p) => p.orgId === org?.id).map((p) => p.id) : st.programmes.map((p) => p.id));
  const mLabel = (m: string) => date(`${m}-15T00:00:00Z`, "month");
  const roleMix = (["ENT", "SEL", "BUY", "SME", "TRN", "INS"] as const).map((r) => ({ r, n: new Set(st.memberships.filter((m) => m.roles.includes(r)).map((m) => m.userId)).size }));
  const colors = ["#2563a8", "#0f5c4d", "#9a5b00", "#16794a", "#6b4ab0", "#b42318"];
  return (
    <div>
      <DashHeader id="D15" subtitle={scoped ? tx("Outcomes for your organization's programmes.", "আপনার প্রতিষ্ঠানের কর্মসূচির ফলাফল।") : tx("Platform-wide participation, outcomes and revenue. GMV is shown separately from revenue.", "প্ল্যাটফর্মজুড়ে অংশগ্রহণ, ফলাফল ও আয়। GMV আয় থেকে আলাদা দেখানো হয়েছে।")} />
      <SimNotice className="mb-5">{tx("Charts combine a labelled sample history with live prototype activity. FS figures are projections, not results.", "চার্টে চিহ্নিত নমুনা ইতিহাস ও প্রোটোটাইপের লাইভ কার্যকলাপ একসঙ্গে। FS সংখ্যা প্রক্ষেপণ, ফলাফল নয়।")}</SimNotice>
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Learners", "শিক্ষার্থী")} value={scoped ? om.enrolled : k.learners} format={num} icon={<GraduationCap />} />
        <StatCard label={tx("Revenue-generating sellers", "আয়কারী বিক্রেতা")} value={scoped ? om.firstTxn : k.revSellers} format={num} icon={<Store />} tone="#9a5b00" />
        <StatCard label={tx("Marketplace GMV (not revenue)", "মার্কেটপ্লেস GMV (আয় নয়)")} value={scoped ? om.gmv : k.gmv} format={bdt} icon={<Banknote />} tone="#2563a8" />
        {!scoped ? <StatCard label={tx("Platform revenue", "প্ল্যাটফর্মের আয়")} value={k.revenue} format={bdt} hint={tx("fees + paid invoices", "ফি + পরিশোধিত ইনভয়েস")} icon={<BadgeCheck />} tone="#16794a" /> : <StatCard label={tx("Certified", "সনদপ্রাপ্ত")} value={om.certified} format={num} icon={<BadgeCheck />} tone="#16794a" />}
      </Stagger>
      {!scoped && (
        <Card className="mt-5 p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="text-[14px] font-semibold text-ink-900">{tx("GMV vs platform revenue, last 6 months", "GMV বনাম প্ল্যাটফর্ম আয়, গত ৬ মাস")}</p><Legend items={[{ label: "GMV", color: "#2563a8" }, { label: tx("Revenue", "আয়"), color: "#0f5c4d" }]} /></div>
          <AreaChart labels={k.months.map(mLabel)} series={[{ name: "GMV", values: k.gmvSeries, color: "#2563a8" }, { name: tx("Revenue", "আয়"), values: k.revSeries, color: "#0f5c4d" }]} format={bdt} height={240} />
        </Card>
      )}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2"><p className="mb-3 text-[14px] font-semibold text-ink-900">{tx("Outcome chain", "ফলাফল শৃঙ্খল")}</p><Funnel format={num} steps={[{ label: tx("Enrolled", "নিবন্ধিত"), value: om.enrolled }, { label: tx("Completed", "সম্পন্ন"), value: om.completed }, { label: tx("Certified", "সনদপ্রাপ্ত"), value: om.certified }, { label: tx("Listed", "লিস্টেড"), value: om.listed }, { label: tx("First verified sale", "প্রথম যাচাইকৃত বিক্রি"), value: om.firstTxn }]} /></Card>
        <Card className="p-5"><p className="mb-3 text-[14px] font-semibold text-ink-900">{tx("Participation by role", "ভূমিকাভিত্তিক অংশগ্রহণ")}</p><div className="flex justify-center"><Donut data={roleMix.map((x, i) => ({ label: x.r, value: x.n, color: colors[i] }))} center={<span className="text-[20px] font-semibold tabular">{num(k.users)}</span>} /></div><div className="mt-3"><Legend items={roleMix.map((x, i) => ({ label: x.r, value: num(x.n), color: colors[i] }))} /></div></Card>
      </div>
      {!scoped && (
        <Card className="mt-5 p-5">
          <p className="text-[14px] font-semibold text-ink-900">{tx("KPIs against FS Year-1 targets", "FS প্রথম বছরের লক্ষ্যের বিপরীতে KPI")}</p>
          <p className="mb-4 text-[12.5px] text-ink-500">{tx("Targets are Feasibility Study projections. Prototype counts are tiny sample data.", "লক্ষ্যগুলো সম্ভাব্যতা সমীক্ষার প্রক্ষেপণ। প্রোটোটাইপের সংখ্যা ক্ষুদ্র নমুনা ডেটা।")}</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {([["users", tx("Users", "ব্যবহারকারী"), k.users], ["learners", tx("Learners", "শিক্ষার্থী"), k.learners], ["sellers", tx("Sellers", "বিক্রেতা"), k.sellers], ["revSellers", tx("Revenue-generating", "আয়কারী"), k.revSellers], ["contracts", tx("Institutional contracts", "প্রাতিষ্ঠানিক চুক্তি"), k.contracts]] as const).map(([key, label, v]) => (
              <div key={key}><p className="text-[12.5px] text-ink-500">{label}</p><p className="text-[18px] font-semibold tabular">{num(v)} <span className="text-[12px] font-normal text-ink-400">/ {num(FS_Y1[key])}</span></p><ProgressBar value={(v / FS_Y1[key]) * 100} size="sm" label={label} /></div>
            ))}
          </div>
        </Card>
      )}
      <div className="mt-5"><PlaceholderPanel status="C" title={tx("Employment outcomes", "কর্মসংস্থান ফলাফল")} note={tx("Jobs created and employment are not captured by any SRS FR, so they are not tracked (App F 'employment' = C).", "সৃষ্ট চাকরি ও কর্মসংস্থান কোনো SRS FR-এ নেই, তাই ট্র্যাক হয় না (App F 'employment' = C)।")} /></div>
    </div>
  );
}
