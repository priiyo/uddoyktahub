"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { KeyRound, ListChecks, Settings2, ShieldAlert, Tags, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { StatusTag } from "@/components/ui/demo";
import { ROLES } from "@/lib/rbac";
import type { RoleCode } from "@/data/types";
import { EntHero, Panel, FnFooter, ghostOnDark, EASE } from "@/components/ent/kit";
import { Bars, linkCls } from "./bits";

/** D01 Super Admin: configuration, users, roles, permissions (matrix pending AP-08), governance. Plus blueprint addition: system-health tile (status C). */
export function AdminHome() {
  const { tx, L, num, rel } = useI18n();
  const st = useApp();
  const reduce = useReducedMotion();
  const roleCounts = (Object.keys(ROLES) as RoleCode[]).filter((r) => r !== "VIS").map((r) => ({ label: L(ROLES[r].short), value: new Set(st.memberships.filter((m) => m.roles.includes(r)).map((m) => m.userId)).size }));
  const pending = (st.config.pendingFeeChange ? 1 : 0) + st.refunds.filter((r) => r.status === "requested").length;
  const sensitive = st.audit.filter((a) => a.severity === "warning" || a.severity === "critical").sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);
  const degraded = st.apiServices.filter((s) => s.status !== "operational");
  const suspended = st.users.filter((u) => u.status === "suspended").length;
  const verifiedOrgs = st.orgs.filter((o) => o.verified === "verified").length;
  const flagsOn = st.flags.filter((f) => f.enabled).length;
  const tiles = [
    { icon: Users, v: num(st.users.length), l: tx(`people · ${suspended} suspended`, `জন · ${num(suspended)} স্থগিত`), href: "/app/admin/users" },
    { icon: KeyRound, v: `${num(verifiedOrgs)}/${num(st.orgs.length)}`, l: tx("organisations verified", "প্রতিষ্ঠান যাচাইকৃত"), href: "/app/ops/verifications" },
    { icon: ListChecks, v: num(pending), l: tx("approvals waiting", "অনুমোদন অপেক্ষমাণ"), href: "/app/admin/approvals", accent: pending > 0 },
    { icon: Settings2, v: `${num(flagsOn)}/${num(st.flags.length)}`, l: tx("feature flags on", "ফিচার ফ্ল্যাগ চালু"), href: "/app/admin/flags" },
  ];
  const cfg = [
    { l: tx("Commission", "কমিশন"), v: `${num(st.config.commissionPct)}%` },
    { l: tx("OTP validity", "ওটিপির মেয়াদ"), v: `${num(st.config.otpTtlSec / 60)} ${tx("min", "মিনিট")}` },
    { l: tx("Session timeout", "সেশন টাইমআউট"), v: `${num(st.config.sessionMinutes)} ${tx("min", "মিনিট")}` },
    { l: tx("Upload limit", "আপলোড সীমা"), v: `${num(st.config.maxUploadMb)} MB` },
    { l: tx("AI uses per day", "দিনে এআই ব্যবহার"), v: num(st.config.aiQuotaPerDay) },
  ];
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold">D01</span>{tx("Platform admin", "প্ল্যাটফর্ম অ্যাডমিন")}</span>}
        title={pending ? tx(`${pending} approval${pending === 1 ? "" : "s"} need you`, `${num(pending)}টি অনুমোদন আপনার অপেক্ষায়`) : tx("Platform settings, people and governance", "প্ল্যাটফর্ম সেটিং, মানুষ ও শাসন")}
        sub={tx("Configuration, people and roles, and every sensitive change on record.", "কনফিগারেশন, মানুষ ও ভূমিকা, আর প্রতিটি সংবেদনশীল পরিবর্তনের রেকর্ড।")}
        actions={<><Link href="/app/admin/approvals"><Button variant="lime"><ListChecks className="h-4 w-4" />{tx("Approvals", "অনুমোদন")}</Button></Link><Link href="/app/admin/configuration"><Button variant="ghost" className={ghostOnDark}><Settings2 className="h-4 w-4" />{tx("Settings", "সেটিং")}</Button></Link></>}
        art={
          <div className="ml-auto grid max-w-[400px] grid-cols-2 gap-2.5">
            {tiles.map((t, i) => (
              <motion.div key={i} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.08, duration: 0.5, ease: EASE }}>
                <Link href={t.href} className="block rounded-2xl border border-white/10 bg-white/[0.05] p-3.5 hover:bg-white/[0.09]">
                  <t.icon className={`h-4 w-4 ${t.accent ? "text-lime-300" : "text-white/50"}`} />
                  <p className={`mt-2 text-[22px] leading-none font-semibold tabular ${t.accent ? "text-lime-300" : ""}`}>{t.v}</p>
                  <p className="mt-1.5 text-[11.5px] leading-tight text-white/55">{t.l}</p>
                </Link>
              </motion.div>
            ))}
          </div>
        }
      />

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <Panel icon="heart" tone="#1d7340" title={<span className="flex flex-wrap items-center gap-2">{tx("System health", "সিস্টেমের অবস্থা")}<StatusTag status="C" /></span>} sub={tx("Blueprint addition. Simulated provider status; real monitoring needs infrastructure (NFR-AVL-001).", "ব্লুপ্রিন্ট সংযোজন। সিমুলেটেড প্রোভাইডার অবস্থা; আসল পর্যবেক্ষণে অবকাঠামো দরকার (NFR-AVL-001)।")}>
          <ul className="grid grid-cols-2 gap-2">{st.apiServices.map((s) => <li key={s.id} className={`rounded-xl border p-2.5 ${s.status === "operational" ? "border-black/[0.06]" : "border-warning-600/30 bg-warning-50"}`}><span className="flex items-center gap-1.5"><span className="relative flex h-2 w-2">{s.status === "operational" && !reduce && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success-600 opacity-40" />}<span className={`relative h-2 w-2 rounded-full ${s.status === "operational" ? "bg-success-600" : s.status === "degraded" ? "bg-warning-600" : "bg-danger-600"}`} /></span><span className="truncate text-[12px] font-medium text-ink-900">{s.name}</span></span><span className="mt-1 block"><StatusBadge status={s.status} /></span></li>)}</ul>
          <Link href="/app/admin/integrations/dashboard" className={`mt-3 inline-block ${linkCls}`}>{degraded.length ? tx(`${degraded.length} need attention`, `${num(degraded.length)}টিতে মনোযোগ দরকার`) : tx("Integrations", "ইন্টিগ্রেশন")}</Link>
        </Panel>
        <Panel icon="users" tone="#7a3670" title={tx("People by role", "ভূমিকা অনুযায়ী মানুষ")} action={<Link href="/app/admin/roles" className={`inline-flex items-center gap-1 ${linkCls}`}><KeyRound className="h-3.5 w-3.5" />{tx("Matrix", "ম্যাট্রিক্স")}</Link>} sub={tx("Permission matrix is proposed (AP-08)", "অনুমতি ম্যাট্রিক্স প্রস্তাবিত (AP-08)")} delay={0.05}>
          <Bars items={roleCounts} color="#7a3670" format={num} />
        </Panel>
        <Panel icon="gear" tone="#434a60" title={tx("Configuration", "কনফিগারেশন")} delay={0.1}>
          <ul className="divide-y divide-line text-[13px]">{cfg.map((c) => <li key={c.l} className="flex justify-between py-2"><span className="text-ink-600">{c.l}</span><b className="font-semibold tabular text-ink-900">{c.v}</b></li>)}</ul>
          <div className="mt-3 flex flex-wrap gap-3"><Link href="/app/admin/configuration" className={linkCls}>{tx("Edit settings", "সেটিং সম্পাদনা")}</Link><Link href="/app/admin/taxonomy" className={`inline-flex items-center gap-1 ${linkCls}`}><Tags className="h-3.5 w-3.5" />{tx("Categories", "ক্যাটাগরি")}</Link></div>
        </Panel>
      </div>

      <Panel className="mt-5" icon="shield" tone="#b42318" title={tx("Governance: recent sensitive actions", "শাসন: সাম্প্রতিক সংবেদনশীল কাজ")} action={<Link href="/app/audit/log" className={linkCls}>{tx("Audit log", "অডিট লগ")}</Link>}>
        <ol className="relative ml-2 space-y-4 border-l border-line pl-5">{sensitive.map((a) => (
          <li key={a.id} className="relative">
            <span className={`absolute top-1 -left-[27px] flex h-3.5 w-3.5 items-center justify-center rounded-full ring-4 ring-white ${a.severity === "critical" ? "bg-danger-600" : "bg-gold-400"}`} />
            <div className="flex flex-wrap items-baseline gap-x-2"><b className="font-mono text-[12.5px] font-medium text-ink-900">{a.action}</b><span className="text-[11.5px] text-ink-400">{rel(a.at)}</span></div>
            <p className="truncate text-[12px] text-ink-500"><ShieldAlert className="mr-1 inline h-3 w-3" />{st.users.find((u) => u.id === a.actorId)?.name ?? a.actorId} · {a.entity} {a.entityId}{a.detail ? ` · ${a.detail}` : ""}</p>
          </li>))}</ol>
      </Panel>
      <FnFooter id="D01" />
    </div>
  );
}
