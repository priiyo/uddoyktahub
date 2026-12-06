"use client";
import Link from "next/link";
import { Activity, Building2, KeyRound, ListChecks, Settings2, ShieldAlert, Tags, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { DashHeader } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status";
import { StatusTag } from "@/components/ui/demo";
import { ROLES } from "@/lib/rbac";
import type { RoleCode } from "@/data/types";

/** D01 Super Admin: configuration, users, roles, permissions (matrix pending AP-08), governance. Plus blueprint addition: system-health tile (status C). */
export default function AdminHome() {
  const { tx, L, num, rel } = useI18n();
  const st = useApp();
  const roleCounts = (Object.keys(ROLES) as RoleCode[]).filter((r) => r !== "VIS").map((r) => ({ r, n: new Set(st.memberships.filter((m) => m.roles.includes(r)).map((m) => m.userId)).size }));
  const pending = (st.config.pendingFeeChange ? 1 : 0) + st.refunds.filter((r) => r.status === "requested").length;
  const sensitive = st.audit.filter((a) => a.severity === "warning" || a.severity === "critical").sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);
  const degraded = st.apiServices.filter((s) => s.status !== "operational");
  return (
    <div>
      <DashHeader id="D01" subtitle={tx("Platform configuration, people and governance.", "প্ল্যাটফর্ম কনফিগারেশন, মানুষ ও শাসন।")} />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Users", "ব্যবহারকারী")} value={st.users.length} format={num} icon={<Users />} hint={tx(`${st.users.filter((u) => u.status === "suspended").length} suspended`, `${num(st.users.filter((u) => u.status === "suspended").length)} জন স্থগিত`)} />
        <StatCard label={tx("Organisations", "প্রতিষ্ঠান")} value={st.orgs.length} format={num} icon={<Building2 />} tone="#2563a8" hint={tx(`${st.orgs.filter((o) => o.verified === "verified").length} verified`, `${num(st.orgs.filter((o) => o.verified === "verified").length)}টি যাচাইকৃত`)} />
        <StatCard label={tx("Approvals waiting", "অপেক্ষমাণ অনুমোদন")} value={pending} format={num} icon={<ListChecks />} tone="#9a5b00" />
        <StatCard label={tx("Feature flags on", "চালু ফিচার ফ্ল্যাগ")} value={st.flags.filter((f) => f.enabled).length} format={(n) => `${num(n)}/${num(st.flags.length)}`} icon={<Settings2 />} tone="#16794a" />
      </Stagger>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center gap-2"><Activity className="h-4 w-4 text-ink-500" /><p className="font-semibold text-ink-900">{tx("System health", "সিস্টেমের অবস্থা")}</p><StatusTag status="C" /><span className="rounded bg-ink-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-ink-600">{tx("Blueprint addition", "ব্লুপ্রিন্ট সংযোজন")}</span></div>
          <p className="mt-1 text-[12px] text-ink-500">{tx("Simulated provider status. Real monitoring needs infrastructure (NFR-AVL-001).", "সিমুলেটেড প্রোভাইডার অবস্থা। আসল পর্যবেক্ষণে অবকাঠামো দরকার (NFR-AVL-001)।")}</p>
          <ul className="mt-3 space-y-2">{st.apiServices.map((s) => <li key={s.id} className="flex items-center gap-2 text-[13px]"><span className={`h-2 w-2 rounded-full ${s.status === "operational" ? "bg-success-600" : s.status === "degraded" ? "bg-warning-600" : "bg-danger-600"}`} /><span className="flex-1 truncate">{s.name}</span><StatusBadge status={s.status} /></li>)}</ul>
          <Link href="/app/admin/integrations/dashboard" className="mt-3 inline-block text-[13px] font-medium text-brand-700 hover:underline">{degraded.length ? tx(`${degraded.length} need attention`, `${num(degraded.length)}টিতে মনোযোগ দরকার`) : tx("Integrations", "ইন্টিগ্রেশন")}</Link>
        </Card>
        <Card className="p-5">
          <p className="font-semibold text-ink-900">{tx("People by role", "ভূমিকা অনুযায়ী মানুষ")}</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px]">{roleCounts.map(({ r, n }) => <li key={r} className="flex justify-between"><span className="truncate text-ink-600">{L(ROLES[r].short)}</span><b className="font-medium tabular">{num(n)}</b></li>)}</ul>
          <Link href="/app/admin/roles" className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-brand-700 hover:underline"><KeyRound className="h-3.5 w-3.5" />{tx("Permission matrix (proposed, AP-08)", "অনুমতি ম্যাট্রিক্স (প্রস্তাবিত, AP-08)")}</Link>
        </Card>
        <Card className="p-5">
          <p className="font-semibold text-ink-900">{tx("Configuration", "কনফিগারেশন")}</p>
          <ul className="mt-3 space-y-1.5 text-[13px]">
            <li className="flex justify-between"><span className="text-ink-600">{tx("Commission", "কমিশন")}</span><b className="font-medium">{num(st.config.commissionPct)}%</b></li>
            <li className="flex justify-between"><span className="text-ink-600">{tx("OTP validity", "ওটিপির মেয়াদ")}</span><b className="font-medium">{num(st.config.otpTtlSec / 60)} {tx("min", "মিনিট")}</b></li>
            <li className="flex justify-between"><span className="text-ink-600">{tx("Session timeout", "সেশন টাইমআউট")}</span><b className="font-medium">{num(st.config.sessionMinutes)} {tx("min", "মিনিট")}</b></li>
            <li className="flex justify-between"><span className="text-ink-600">{tx("Upload limit", "আপলোড সীমা")}</span><b className="font-medium">{num(st.config.maxUploadMb)} MB</b></li>
            <li className="flex justify-between"><span className="text-ink-600">{tx("AI uses per day", "দিনে এআই ব্যবহার")}</span><b className="font-medium">{num(st.config.aiQuotaPerDay)}</b></li>
          </ul>
          <div className="mt-3 flex flex-wrap gap-3 text-[13px]"><Link href="/app/admin/configuration" className="font-medium text-brand-700 hover:underline">{tx("Edit settings", "সেটিং সম্পাদনা")}</Link><Link href="/app/admin/taxonomy" className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"><Tags className="h-3.5 w-3.5" />{tx("Categories", "ক্যাটাগরি")}</Link></div>
        </Card>
      </div>
      <Card className="mt-5">
        <CardHeader title={tx("Governance: recent sensitive actions", "শাসন: সাম্প্রতিক সংবেদনশীল কাজ")} action={<Link href="/app/audit/log" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("Audit log", "অডিট লগ")}</Link>} />
        <ul className="divide-y divide-line">{sensitive.map((a) => <li key={a.id} className="flex items-center gap-3 px-5 py-2.5 text-[13px]"><ShieldAlert className={`h-4 w-4 ${a.severity === "critical" ? "text-danger-600" : "text-warning-600"}`} /><span className="min-w-0 flex-1"><b className="font-mono text-[12.5px] font-medium text-ink-900">{a.action}</b><span className="block truncate text-[12px] text-ink-500">{st.users.find((u) => u.id === a.actorId)?.name ?? a.actorId} · {a.entity} {a.entityId}{a.detail ? ` · ${a.detail}` : ""}</span></span><span className="text-[12px] text-ink-400">{rel(a.at)}</span></li>)}</ul>
      </Card>
    </div>
  );
}
