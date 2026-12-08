"use client";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { SimNotice } from "@/components/ui/demo";
import { BarChart, HBars, Legend } from "@/components/charts";
import { ProgressBar } from "@/components/ui/progress";
import { statusLabel } from "@/components/shared/status";
import { FS_Y1, platformKpis } from "@/services/metrics";
import { ROLES, ROLE_ORDER } from "@/lib/rbac";

/** X-22 Platform metrics (FR-ANL-001/004): actuals vs FS Year-1 targets, GMV kept apart from revenue, users by role, orders by status. */
export default function PlatformMetrics() {
  const { tx, L, num, bdt, date, lang } = useI18n();
  const st = useApp();
  const k = platformKpis(st);
  const rows = [
    { label: tx("Registered users", "নিবন্ধিত ব্যবহারকারী"), v: k.users, t: FS_Y1.users },
    { label: tx("Learners", "শিক্ষার্থী"), v: k.learners, t: FS_Y1.learners },
    { label: tx("Sellers", "বিক্রেতা"), v: k.sellers, t: FS_Y1.sellers },
    { label: tx("Revenue-generating sellers", "আয়কারী বিক্রেতা"), v: k.revSellers, t: FS_Y1.revSellers },
    { label: tx("Active institutional contracts", "সক্রিয় প্রাতিষ্ঠানিক চুক্তি"), v: k.contracts, t: FS_Y1.contracts },
  ];
  const byRole = ROLE_ORDER.filter((r) => r !== "VIS").map((r) => ({ label: L(ROLES[r].short), value: new Set(st.memberships.filter((m) => m.roles.includes(r)).map((m) => m.userId)).size }));
  const statuses = Array.from(new Set(st.orders.map((o) => o.status)));
  return (
    <div>
      <PageHeader title={tx("Platform metrics", "প্ল্যাটফর্ম মেট্রিক্স")} subtitle={tx("Demo actuals against the Feasibility Study's Year-1 targets.", "ফিজিবিলিটি স্টাডির প্রথম বছরের লক্ষ্যের বিপরীতে ডেমো প্রকৃত মান।")} />
      <SimNotice className="mb-4">{tx("Targets are FS projections, not results, and the FS figures are not yet adopted (AP-01). GMV is the value of paid orders and is never counted as revenue; revenue is commission plus paid subscriptions and fees.", "লক্ষ্যগুলো FS-এর প্রক্ষেপণ, ফলাফল নয়; FS-এর সংখ্যা এখনো গৃহীত হয়নি (AP-01)। GMV হলো পরিশোধিত অর্ডারের মূল্য, কখনো আয় হিসেবে গণনা হয় না; আয় = কমিশন + পরিশোধিত সাবস্ক্রিপশন ও ফি।")}</SimNotice>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card className="p-5">
          <p className="font-semibold text-ink-900">{tx("Against Year-1 targets (FS, projection)", "প্রথম বছরের লক্ষ্যের বিপরীতে (FS, প্রক্ষেপণ)")}</p>
          <ul className="mt-4 space-y-4">{rows.map((r) => (
            <li key={r.label}>
              <div className="flex items-baseline justify-between text-[13px]"><span className="text-ink-700">{r.label}</span><span className="tabular text-ink-500"><b className="font-semibold text-ink-900">{num(r.v)}</b> / {num(r.t)}</span></div>
              <ProgressBar value={Math.min(100, (r.v / r.t) * 100)} className="mt-1.5" />
            </li>))}</ul>
        </Card>
        <Card className="p-5">
          <p className="font-semibold text-ink-900">{tx("People by role", "ভূমিকা অনুযায়ী ব্যক্তি")}</p>
          <p className="text-[12px] text-ink-500">{tx("One person can hold several roles.", "একজন একাধিক ভূমিকা রাখতে পারেন।")}</p>
          <div className="mt-3"><HBars items={byRole} format={num} /></div>
        </Card>
      </div>
      <Card className="mt-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="font-semibold text-ink-900">{tx("GMV and revenue are different numbers", "GMV ও আয় আলাদা সংখ্যা")}</p><p className="text-[12px] text-ink-500">{tx("Last 6 months. Earlier months are labelled sample history; the current month adds live demo activity.", "শেষ ৬ মাস। আগের মাসগুলো নমুনা ইতিহাস; চলতি মাসে লাইভ ডেমো কার্যক্রম যোগ হয়।")}</p></div>
          <Legend items={[{ label: "GMV", value: bdt(k.gmv), color: "#9fb8b1" }, { label: tx("Revenue", "আয়"), value: bdt(k.revenue), color: "#1d7a65" }]} />
        </div>
        <div className="mt-4"><BarChart labels={k.months.map((m) => date(`${m}-01`, "month"))} series={[{ name: "GMV", values: k.gmvSeries, color: "#9fb8b1" }, { name: lang === "bn" ? "আয়" : "Revenue", values: k.revSeries, color: "#1d7a65" }]} format={(n) => bdt(n)} /></div>
      </Card>
      <Card className="mt-5 p-5">
        <p className="font-semibold text-ink-900">{tx("Orders by status", "অবস্থা অনুযায়ী অর্ডার")}</p>
        <div className="mt-3"><HBars items={statuses.map((s) => ({ label: statusLabel(s, lang), value: st.orders.filter((o) => o.status === s).length }))} format={num} color="#2563a8" /></div>
      </Card>
    </div>
  );
}
