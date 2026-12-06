"use client";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { Card, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status";
import { ProgressBar } from "@/components/ui/progress";

/** D12 Incubation dashboard: every App F function is status C (UI only) pending AP-05. */
export default function IncubationDashboard() {
  const { tx, L, num } = useI18n();
  const st = useApp();
  return (
    <div>
      <DashHeader id="D12" subtitle={tx("Applications, milestones and readiness for incubation programmes (UI prototype).", "ইনকিউবেশন কর্মসূচির আবেদন, মাইলফলক ও প্রস্তুতি (UI প্রোটোটাইপ)।")} />
      <Card>
        <CardHeader title={tx("Applicants (sample)", "আবেদনকারী (নমুনা)")} />
        <ul className="divide-y divide-line">{st.incubation.map((a) => { const u = st.users.find((x) => x.id === a.userId); const d = a.milestones.filter((m) => m.done).length; return (
          <li key={a.id} className="grid gap-2 px-5 py-3 sm:grid-cols-[1fr_160px_100px] sm:items-center"><div><p className="text-[13.5px] font-medium text-ink-900">{u ? L({ en: u.name, bn: u.nameBn }) : a.userId}</p><p className="text-[12px] text-ink-500">{L(a.programme)}</p></div><div><ProgressBar value={(d / Math.max(1, a.milestones.length)) * 100} size="sm" /><p className="mt-1 text-[11.5px] text-ink-500">{tx(`${d}/${a.milestones.length} milestones · readiness ${a.readinessScore}`, `${num(d)}/${num(a.milestones.length)} মাইলফলক · প্রস্তুতি ${num(a.readinessScore)}`)}</p></div><StatusBadge status={a.status} /></li>); })}</ul>
      </Card>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <PlaceholderPanel status="C" title={tx("Selection panels and scoring", "নির্বাচন প্যানেল ও স্কোরিং")} note={tx("Not defined in the SRS. Needs AP-05 and a programme policy.", "SRS-এ সংজ্ঞায়িত নয়। AP-05 ও কর্মসূচি নীতিমালা দরকার।")} />
        <PlaceholderPanel status="C" title={tx("Investor and funding links", "বিনিয়োগকারী ও অর্থায়ন সংযোগ")} note={tx("Finance Link appears only in the CP and App F. No lending or investment flows in the MVP (C-02).", "ফাইন্যান্স লিংক শুধু CP ও App F-এ আছে। এমভিপিতে ঋণ বা বিনিয়োগ প্রবাহ নেই (C-02)।")} />
      </div>
    </div>
  );
}
