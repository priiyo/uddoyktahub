"use client";
import Link from "next/link";
import { FileSearch, KeyRound, ShieldAlert, ShieldCheck } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HBars } from "@/components/charts";
import { StatusTag } from "@/components/ui/demo";
import { detectAlerts } from "@/services/security";

/** D19 Security & Audit: access logs (A), audit trails (A), suspicious activity (B, DEMO alert), compliance (C). Read-only for Auditor. */
export default function AuditDashboard() {
  const { tx, L, num, rel } = useI18n();
  const st = useApp();
  const name = (id: string) => st.users.find((u) => u.id === id)?.name ?? (id === "SYSTEM" ? "System" : id);
  const logins = st.audit.filter((e) => e.action.startsWith("auth."));
  const alerts = detectAlerts(st.audit);
  const byAction = Object.entries(st.audit.reduce<Record<string, number>>((a, e) => ((a[e.action.split(".")[0]] = (a[e.action.split(".")[0]] ?? 0) + 1), a), {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const mfa = st.users.filter((u) => u.mfaEnabled).length;
  return (
    <div>
      <DashHeader id="D19" subtitle={tx("Who did what, when, and what looks unusual. Read-only.", "কে কখন কী করেছে, আর কী অস্বাভাবিক। শুধু পড়ার জন্য।")} actions={<Link href="/app/audit/log"><Button>{tx("Open audit log", "অডিট লগ খুলুন")}</Button></Link>} />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Audit events", "অডিট ইভেন্ট")} value={st.audit.length} format={num} icon={<FileSearch />} />
        <StatCard label={tx("Sign-in events", "সাইন-ইন ইভেন্ট")} value={logins.length} format={num} icon={<KeyRound />} tone="#2563a8" />
        <StatCard demo label={tx("Open alerts", "খোলা সতর্কতা")} value={alerts.length} format={num} icon={<ShieldAlert />} tone="#b42318" />
        <StatCard label={tx("People with MFA on", "MFA চালু থাকা ব্যক্তি")} value={mfa} format={(n) => `${num(n)}/${num(st.users.length)}`} icon={<ShieldCheck />} tone="#1d7a65" />
      </Stagger>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-2"><p className="font-semibold text-ink-900">{tx("Suspicious activity", "সন্দেহজনক কার্যক্রম")}</p><StatusTag status="B" refs="FR-GOV-005" /></div>
          <p className="text-[12px] text-ink-500">{tx("DEMO alerts. Only the bulk-export rule comes from the SRS; the others are suggestions.", "ডেমো সতর্কতা। শুধু বাল্ক-রপ্তানি নিয়মটি SRS থেকে; বাকিগুলো পরামর্শ।")}</p>
          <ul className="mt-3 divide-y divide-line">{alerts.length ? alerts.slice(0, 6).map((a) => (
            <li key={a.id} className="flex items-start gap-3 py-2.5">
              <ShieldAlert className={a.severity === "critical" ? "mt-0.5 h-4 w-4 text-danger-600" : "mt-0.5 h-4 w-4 text-warning-600"} />
              <div className="min-w-0 flex-1"><p className="text-[13px] font-medium text-ink-900">{L(a.title)}</p><p className="text-[12px] text-ink-500">{name(a.actorId)} · {rel(a.at)}</p></div>
              <Badge tone={a.rule === "FR-GOV-005" ? "brand" : "neutral"}>{a.rule === "FR-GOV-005" ? a.rule : tx("Suggestion", "পরামর্শ")}</Badge>
            </li>)) : <li className="py-6 text-center text-[13px] text-ink-500">{tx("Nothing unusual right now.", "এই মুহূর্তে অস্বাভাবিক কিছু নেই।")}</li>}</ul>
          <Link href="/app/audit/security" className="mt-2 inline-block text-[13px] font-medium text-brand-700 hover:underline">{tx("All security events →", "সব নিরাপত্তা ইভেন্ট →")}</Link>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2"><p className="font-semibold text-ink-900">{tx("Audit trail by area", "এলাকা অনুযায়ী অডিট ট্রেইল")}</p><StatusTag status="A" refs="FR-ADM-005" /></div>
          <div className="mt-3"><HBars items={byAction.map(([k, v]) => ({ label: k, value: v }))} format={num} /></div>
        </Card>
      </div>
      <div className="mt-5">
        <PlaceholderPanel status="C" title={tx("Compliance", "সম্মতি (কমপ্লায়েন্স)")} note={tx("SRS §8.5 describes privacy and data-protection duties without an FR. Retention periods are proposed, not approved (see Retention). No compliance status is claimed.", "SRS §৮.৫-এ FR ছাড়া গোপনীয়তা ও ডেটা সুরক্ষার দায়িত্বের বর্ণনা আছে। সংরক্ষণকাল প্রস্তাবিত, অনুমোদিত নয় (সংরক্ষণ নীতি দেখুন)। কোনো কমপ্লায়েন্স অবস্থা দাবি করা হয়নি।")} />
      </div>
    </div>
  );
}
