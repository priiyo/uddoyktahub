"use client";
import { useState } from "react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { Tabs } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SimNotice } from "@/components/ui/demo";
import { Donut, Legend } from "@/components/charts";
import { ROLES } from "@/lib/rbac";
import { detectAlerts, type Alert } from "@/services/security";
import type { AuditEvent } from "@/data/types";

/** X-19 Security events (FR-GOV-001, FR-GOV-005, FR-IAM-006, NFR-SEC-004): sign-ins, alerts and MFA coverage of privileged roles. Read-only. */
export default function SecurityEvents() {
  const { tx, L, num, dateTime, rel } = useI18n();
  const st = useApp();
  const [tab, setTab] = useState<"signin" | "alerts" | "mfa">("signin");
  const name = (id: string) => st.users.find((u) => u.id === id)?.name ?? id;
  const signins = st.audit.filter((e) => e.action.startsWith("auth.") || e.action.startsWith("session.") || e.action === "password.change");
  const alerts = detectAlerts(st.audit);
  const privileged = st.users.filter((u) => st.memberships.some((m) => m.userId === u.id && m.roles.some((r) => ["ADM", "FIN", "OPS", "SUP", "AUD"].includes(r)))).map((u) => ({ ...u, roles: Array.from(new Set(st.memberships.filter((m) => m.userId === u.id).flatMap((m) => m.roles))) }));
  const on = privileged.filter((u) => u.mfaEnabled).length;
  return (
    <div>
      <PageHeader title={tx("Security events", "নিরাপত্তা ইভেন্ট")} subtitle={tx("Sign-ins, lockouts, alerts and MFA coverage.", "সাইন-ইন, লক, সতর্কতা ও MFA কভারেজ।")} />
      <SimNotice className="mb-4">{tx("DEMO data. Real sign-in telemetry, device fingerprints and alert delivery need a backend.", "ডেমো ডেটা। আসল সাইন-ইন টেলিমেট্রি, ডিভাইস শনাক্তকরণ ও সতর্কতা পাঠানোর জন্য ব্যাকএন্ড দরকার।")}</SimNotice>
      <Tabs id="sec" value={tab} onChange={setTab} tabs={[{ value: "signin", label: tx("Sign-in activity", "সাইন-ইন কার্যক্রম"), count: signins.length }, { value: "alerts", label: tx("Alerts", "সতর্কতা"), count: alerts.length }, { value: "mfa", label: tx("MFA coverage", "MFA কভারেজ") }]} />
      <div className="mt-4">
        {tab === "signin" && <DataTable<AuditEvent> rows={signins} initialSort={{ key: "t", dir: "desc" }} search={(e) => `${e.action} ${name(e.entityId)} ${name(e.actorId)}`} columns={[
          { key: "t", header: tx("When", "কখন"), cell: (e) => dateTime(e.at), sort: (e) => e.at },
          { key: "u", header: tx("Account", "অ্যাকাউন্ট"), cell: (e) => name(e.actorId === "SYSTEM" || e.actorId === "anonymous" ? e.entityId : e.actorId) },
          { key: "a", header: tx("Event", "ইভেন্ট"), cell: (e) => <code className="rounded bg-ink-50 px-1.5 py-0.5 text-[12px]">{e.action}</code> },
          { key: "d", header: tx("Detail", "বিস্তারিত"), cell: (e) => e.detail ?? "—", hideOnMobile: true },
          { key: "ip", header: "IP", cell: (e) => <span className="font-mono text-[12px] text-ink-500">{e.ip}</span>, hideOnMobile: true },
          { key: "s", header: tx("Severity", "তীব্রতা"), cell: (e) => <Badge tone={e.severity === "warning" ? "warning" : e.severity === "critical" ? "danger" : "neutral"}>{e.severity}</Badge> },
        ]} />}
        {tab === "alerts" && <DataTable<Alert> rows={alerts} empty={{ title: tx("No alerts", "কোনো সতর্কতা নেই") }} columns={[
          { key: "t", header: tx("Alert", "সতর্কতা"), cell: (a) => <b className="font-medium text-ink-900">{L(a.title)}</b> },
          { key: "u", header: tx("Account", "অ্যাকাউন্ট"), cell: (a) => name(a.actorId) },
          { key: "r", header: tx("Rule basis", "নিয়মের ভিত্তি"), cell: (a) => <Badge tone={a.rule === "FR-GOV-005" ? "brand" : "neutral"}>{a.rule === "FR-GOV-005" ? a.rule : tx("Blueprint suggestion", "ব্লুপ্রিন্ট পরামর্শ")}</Badge> },
          { key: "w", header: tx("Latest", "সর্বশেষ"), cell: (a) => rel(a.at), hideOnMobile: true },
          { key: "s", header: tx("Severity", "তীব্রতা"), cell: (a) => <Badge tone={a.severity === "critical" ? "danger" : "warning"}>{a.severity} · DEMO</Badge> },
        ]} />}
        {tab === "mfa" && <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_1fr]">
          <Card className="flex flex-col items-center p-5">
            <Donut data={[{ label: tx("MFA on", "MFA চালু"), value: on, color: "#1d7a65" }, { label: tx("MFA off", "MFA বন্ধ"), value: privileged.length - on, color: "#d9a441" }]} center={<span className="text-center"><b className="block text-[20px] text-ink-900">{num(on)}/{num(privileged.length)}</b><span className="text-[11px] text-ink-500">{tx("privileged", "সুবিধাপ্রাপ্ত")}</span></span>} />
            <div className="mt-3"><Legend items={[{ label: tx("MFA on", "MFA চালু"), color: "#1d7a65" }, { label: tx("MFA off", "MFA বন্ধ"), color: "#d9a441" }]} /></div>
            <p className="mt-3 text-center text-[12px] text-ink-500">{tx("FR-IAM-006 and NFR-SEC-004 require MFA for privileged roles. Accounts without it are flagged, not blocked, in this demo.", "FR-IAM-006 ও NFR-SEC-004 অনুযায়ী সুবিধাপ্রাপ্ত ভূমিকায় MFA বাধ্যতামূলক। এই ডেমোতে MFA ছাড়া অ্যাকাউন্ট চিহ্নিত হয়, আটকানো হয় না।")}</p>
          </Card>
          <DataTable rows={privileged} columns={[
            { key: "n", header: tx("Person", "ব্যক্তি"), cell: (u) => <b className="font-medium text-ink-900">{L({ en: u.name, bn: u.nameBn })}</b> },
            { key: "r", header: tx("Roles", "ভূমিকা"), cell: (u) => <span className="flex flex-wrap gap-1">{u.roles.map((r) => <span key={r} className="rounded bg-ink-100 px-1.5 py-0.5 text-[11px]">{L(ROLES[r].short)}</span>)}</span> },
            { key: "m", header: "MFA", cell: (u) => (u.mfaEnabled ? <Badge tone="success">{tx("On", "চালু")}</Badge> : <Badge tone="warning">{tx("Off – flagged", "বন্ধ – চিহ্নিত")}</Badge>) },
          ]} />
        </div>}
      </div>
    </div>
  );
}
