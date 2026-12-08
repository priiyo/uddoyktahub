"use client";
import Link from "next/link";
import { Eye, FileSearch, ShieldAlert, ShieldCheck } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PlaceholderPanel } from "@/components/shared/dashboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusTag } from "@/components/ui/demo";
import { detectAlerts } from "@/services/security";
import { EntHero, Panel, Ring, FnFooter, HeroStats, ghostOnDark } from "@/components/ent/kit";
import { HeroBars, Bars, linkCls } from "./bits";

/** D19 Security & Audit: access logs (A), audit trails (A), suspicious activity (B, DEMO alert), compliance (C). Read-only for Auditor. */
export function AuditHome() {
  const { tx, L, num, rel, lang } = useI18n();
  const st = useApp();
  const name = (id: string) => st.users.find((u) => u.id === id)?.name ?? (id === "SYSTEM" ? "System" : id);
  const logins = st.audit.filter((e) => e.action.startsWith("auth."));
  const alerts = detectAlerts(st.audit);
  const byAction = Object.entries(st.audit.reduce<Record<string, number>>((a, e) => ((a[e.action.split(".")[0]] = (a[e.action.split(".")[0]] ?? 0) + 1), a), {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const mfa = st.users.filter((u) => u.mfaEnabled).length;
  const mfaPct = st.users.length ? Math.round((mfa / st.users.length) * 100) : 0;
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * 864e5); return d.toISOString().slice(0, 10); });
  const perDay = days.map((d) => st.audit.filter((e) => e.at.slice(0, 10) === d).length);
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold">D19</span><Eye className="h-3.5 w-3.5" />{tx("Security & audit · read-only", "নিরাপত্তা ও অডিট · শুধু পড়ার জন্য")}</span>}
        title={alerts.length ? tx(`${alerts.length} thing${alerts.length === 1 ? "" : "s"} look unusual`, `${num(alerts.length)}টি বিষয় অস্বাভাবিক লাগছে`) : tx("Nothing unusual right now", "এই মুহূর্তে অস্বাভাবিক কিছু নেই")}
        sub={tx("Who did what, and when. Alerts are DEMO rules.", "কে কখন কী করেছে। সতর্কতাগুলো ডেমো নিয়ম।")}
        actions={<><Link href="/app/audit/log"><Button variant="lime"><FileSearch className="h-4 w-4" />{tx("Open audit log", "অডিট লগ খুলুন")}</Button></Link><Link href="/app/audit/security"><Button variant="ghost" className={ghostOnDark}><ShieldAlert className="h-4 w-4" />{tx("Security events", "নিরাপত্তা ইভেন্ট")}</Button></Link></>}
        art={
          <div className="space-y-3">
            <HeroBars title={tx("Audit events, last 7 days", "অডিট ইভেন্ট, গত ৭ দিন")} labels={days.map((d) => new Date(d + "T12:00:00").toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { weekday: "short" }))} values={perDay} format={num} />
            <div className="ml-auto max-w-[400px]"><HeroStats items={[{ l: tx("audit events", "অডিট ইভেন্ট"), v: num(st.audit.length) }, { l: tx("sign-in events", "সাইন-ইন ইভেন্ট"), v: num(logins.length) }, { l: tx("open alerts (DEMO)", "খোলা সতর্কতা (ডেমো)"), v: num(alerts.length), accent: alerts.length > 0 }]} /></div>
          </div>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel icon="alert" tone="#b42318" title={<span className="flex items-center gap-2">{tx("Suspicious activity", "সন্দেহজনক কার্যক্রম")}<StatusTag status="B" refs="FR-GOV-005" /></span>} sub={tx("DEMO alerts. Only the bulk-export rule comes from the SRS; the others are suggestions.", "ডেমো সতর্কতা। শুধু বাল্ক-রপ্তানি নিয়মটি SRS থেকে; বাকিগুলো পরামর্শ।")} action={<Link href="/app/audit/security" className={linkCls}>{tx("All", "সব")}</Link>}>
          <ul className="space-y-2">{alerts.length ? alerts.slice(0, 6).map((a) => (
            <li key={a.id} className={`flex items-start gap-3 rounded-xl border-l-[3px] bg-ink-50/70 px-3 py-2.5 ${a.severity === "critical" ? "border-danger-600" : "border-gold-400"}`}>
              <ShieldAlert className={a.severity === "critical" ? "mt-0.5 h-4 w-4 text-danger-600" : "mt-0.5 h-4 w-4 text-warning-600"} />
              <div className="min-w-0 flex-1"><p className="text-[13px] font-medium text-ink-900">{L(a.title)}</p><p className="text-[12px] text-ink-500">{name(a.actorId)} · {rel(a.at)}</p></div>
              <Badge tone={a.rule === "FR-GOV-005" ? "brand" : "neutral"}>{a.rule === "FR-GOV-005" ? a.rule : tx("Suggestion", "পরামর্শ")}</Badge>
            </li>)) : <li className="py-6 text-center text-[13px] text-ink-500">{tx("Nothing unusual right now.", "এই মুহূর্তে অস্বাভাবিক কিছু নেই।")}</li>}</ul>
        </Panel>
        <div className="space-y-5">
          <Panel icon="shield" tone="#0f5c4d" title={tx("Two-step sign-in (MFA)", "দুই-ধাপ সাইন-ইন (MFA)")} delay={0.05}>
            <div className="flex items-center gap-4"><Ring value={mfaPct} size={84} stroke={8} color="#1d7a65"><b className="text-[16px] font-semibold tabular">{num(mfaPct)}%</b></Ring><p className="text-[12.5px] text-ink-600"><ShieldCheck className="mr-1 inline h-4 w-4 text-brand-600" />{tx(`${mfa} of ${st.users.length} people have MFA on`, `${num(st.users.length)} জনের মধ্যে ${num(mfa)} জনের MFA চালু`)}</p></div>
          </Panel>
          <Panel icon="chart" tone="#3c4aa8" title={<span className="flex items-center gap-2">{tx("Audit trail by area", "এলাকা অনুযায়ী অডিট ট্রেইল")}<StatusTag status="A" refs="FR-ADM-005" /></span>} delay={0.1}>
            <Bars items={byAction.map(([k, v]) => ({ label: k, value: v }))} color="#3c4aa8" format={num} />
          </Panel>
        </div>
      </div>
      <div className="mt-5">
        <PlaceholderPanel status="C" title={tx("Compliance", "সম্মতি (কমপ্লায়েন্স)")} note={tx("SRS §8.5 describes privacy and data-protection duties without an FR. Retention periods are proposed, not approved (see Retention). No compliance status is claimed.", "SRS §৮.৫-এ FR ছাড়া গোপনীয়তা ও ডেটা সুরক্ষার দায়িত্বের বর্ণনা আছে। সংরক্ষণকাল প্রস্তাবিত, অনুমোদিত নয় (সংরক্ষণ নীতি দেখুন)। কোনো কমপ্লায়েন্স অবস্থা দাবি করা হয়নি।")} />
      </div>
      <FnFooter id="D19" />
    </div>
  );
}
