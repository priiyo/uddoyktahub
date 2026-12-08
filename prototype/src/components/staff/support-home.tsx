"use client";
import Link from "next/link";
import { AlarmClock, ArrowRight, Flag, LifeBuoy, Scale } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PlaceholderPanel } from "@/components/shared/dashboard";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { SLA_HOURS } from "@/services/support";
import { EntHero, Panel, Ring, FnFooter, ghostOnDark } from "@/components/ent/kit";
import { Stack, linkCls } from "./bits";

const COLORS = ["#1d7a65", "#2563a8", "#c98a1b", "#7a3670", "#8a8fa3", "#434a60"];

/** D14 Customer Support: tickets (A), disputes (A), complaints (A), SLA (C, TBD-08), resolution (A). */
export function SupportHome() {
  const { tx, num, rel } = useI18n();
  const st = useApp();
  const now = Date.now();
  const active = st.tickets.filter((t) => t.status === "open" || t.status === "pending").sort((a, b) => a.slaDueAt.localeCompare(b.slaDueAt));
  const breached = active.filter((t) => new Date(t.slaDueAt).getTime() < now);
  const resolved = st.tickets.filter((t) => t.status === "resolved" || t.status === "closed");
  const rate = st.tickets.length ? Math.round((resolved.length / st.tickets.length) * 100) : 0;
  const disputes = st.disputes.filter((d) => d.status === "open" || d.status === "investigating");
  const complaints = st.moderation.filter((m) => m.kind === "report" && m.status === "pending");
  const cats = ["order", "payment", "course", "account", "technical", "other"] as const;
  const catLabel: Record<string, string> = { order: tx("Order", "অর্ডার"), payment: tx("Payment", "পেমেন্ট"), course: tx("Course", "কোর্স"), account: tx("Account", "অ্যাকাউন্ট"), technical: tx("Technical", "প্রযুক্তিগত"), other: tx("Other", "অন্যান্য") };
  const data = cats.map((c, i) => ({ label: catLabel[c], value: st.tickets.filter((t) => t.category === c).length, color: COLORS[i] })).filter((d) => d.value);
  /** share of the SLA window already used, 0..1+ */
  const used = (t: (typeof active)[number]) => { const s = new Date(t.createdAt).getTime(), e = new Date(t.slaDueAt).getTime(); return Math.max(0, (now - s) / Math.max(1, e - s)); };
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold">D14</span>{tx("Customer support", "গ্রাহক সহায়তা")}</span>}
        title={active.length ? tx(`${active.length} ticket${active.length === 1 ? "" : "s"} need a reply`, `${num(active.length)}টি টিকিটে উত্তর বাকি`) : tx("Every ticket has a reply", "সব টিকিটের উত্তর দেওয়া হয়েছে")}
        sub={breached.length ? tx(`${breached.length} past the response target. Tickets, disputes and complaints in one view.`, `${num(breached.length)}টি লক্ষ্য সময় পেরিয়েছে। টিকিট, বিরোধ ও অভিযোগ এক নজরে।`) : tx("Tickets, disputes and complaints in one view.", "টিকিট, বিরোধ ও অভিযোগ এক নজরে।")}
        actions={<><Link href="/app/support/console"><Button variant="lime"><LifeBuoy className="h-4 w-4" />{tx("Open console", "কনসোল খুলুন")}</Button></Link><Link href="/app/ops/disputes"><Button variant="ghost" className={ghostOnDark}><Scale className="h-4 w-4" />{tx("Disputes", "বিরোধ")}</Button></Link></>}
        art={
          <div className="ml-auto flex max-w-[400px] items-center gap-5 rounded-2xl border border-white/10 bg-white/[0.05] p-4">
            <Ring value={rate} size={104} stroke={10} color="#c8f169" track="rgba(255,255,255,0.1)"><span className="text-center"><b className="block text-[22px] leading-none font-semibold tabular">{num(rate)}%</b><span className="text-[10.5px] text-white/55">{tx("resolved", "সমাধান")}</span></span></Ring>
            <ul className="flex-1 space-y-2.5 text-[12.5px]">
              <li className="flex items-center justify-between"><span className="flex items-center gap-2 text-white/70"><i className="h-2 w-2 rounded-full bg-mint-400" />{tx("Open tickets", "খোলা টিকিট")}</span><b className="text-[15px] tabular">{num(active.length)}</b></li>
              <li className="flex items-center justify-between"><span className="flex items-center gap-2 text-white/70"><i className="h-2 w-2 rounded-full bg-[#ff8a7a]" />{tx("Past SLA", "SLA অতিক্রান্ত")}</span><b className="text-[15px] tabular text-[#ffb4a8]">{num(breached.length)}</b></li>
              <li className="flex items-center justify-between"><span className="flex items-center gap-2 text-white/70"><i className="h-2 w-2 rounded-full bg-gold-400" />{tx("Disputes + complaints", "বিরোধ + অভিযোগ")}</span><b className="text-[15px] tabular">{num(disputes.length + complaints.length)}</b></li>
            </ul>
          </div>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel icon="life" tone="#2563a8" title={tx("Tickets needing a reply", "উত্তর বাকি টিকিট")} sub={tx("Bar = share of the response time used (targets are assumptions)", "বার = সাড়ার সময়ের কতটা গেছে (লক্ষ্যমাত্রা অনুমান)")} action={<Link href="/app/support/console" className={linkCls}>{tx("Console", "কনসোল")}</Link>}>
          {active.length === 0 ? <p className="text-[13px] text-ink-500">{tx("All replied.", "সবগুলোর উত্তর দেওয়া হয়েছে।")}</p> : (
            <ul className="-mx-2 space-y-1">{active.map((t) => { const u = used(t); const late = u >= 1; return (
              <li key={t.id}><Link href={`/app/support/console?t=${t.id}`} className="block rounded-xl px-2 py-2.5 hover:bg-ink-50">
                <div className="flex items-center gap-3"><StatusBadge status={t.priority} /><span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink-900">{t.subject}</span><span className={`flex items-center gap-1 text-[12px] ${late ? "font-semibold text-danger-600" : "text-ink-400"}`}><AlarmClock className="h-3.5 w-3.5" />{rel(t.slaDueAt)}</span></div>
                <div className="mt-2 h-1.5 rounded-full bg-ink-100"><div className={`h-full rounded-full ${late ? "bg-danger-600" : u > 0.7 ? "bg-gold-400" : "bg-brand-600"}`} style={{ width: `${Math.min(100, Math.max(4, u * 100))}%` }} /></div>
              </Link></li>); })}</ul>
          )}
        </Panel>
        <Panel icon="pie" tone="#2563a8" title={tx("Tickets by topic", "বিষয় অনুযায়ী টিকিট")} sub={tx(`${st.tickets.length} tickets in total`, `মোট ${num(st.tickets.length)}টি টিকিট`)} delay={0.05}>
          <Stack items={data} format={num} />
        </Panel>
      </div>

      <div className="mt-5 grid grid-cols-1 items-start gap-5 md:grid-cols-3">
        <Panel icon="scale" tone="#9a5b00" title={tx("Disputes", "বিরোধ")} action={<Link href="/app/ops/disputes" className={linkCls}>{tx("Open", "খুলুন")}</Link>}>
          <ul className="space-y-2">{disputes.map((d) => <li key={d.id} className="flex items-center gap-2 text-[13px]"><Scale className="h-3.5 w-3.5 text-gold-600" /><span className="min-w-0 flex-1 truncate">{d.code} · {d.reason}</span><StatusBadge status={d.status} /></li>)}{disputes.length === 0 && <li className="text-[13px] text-ink-500">{tx("None open", "খোলা নেই")}</li>}</ul>
        </Panel>
        <Panel icon="flag" tone="#b42318" title={tx("Complaints", "অভিযোগ")} action={<Link href="/app/ops/reports" className={linkCls}>{tx("Open", "খুলুন")}</Link>} delay={0.05}>
          <ul className="space-y-2">{complaints.map((m) => <li key={m.id} className="flex items-center gap-2 text-[13px]"><Flag className="h-3.5 w-3.5 text-danger-600" /><span className="min-w-0 flex-1 truncate">{m.title}</span><ArrowRight className="h-3.5 w-3.5 text-ink-300" /></li>)}{complaints.length === 0 && <li className="text-[13px] text-ink-500">{tx("None open", "খোলা নেই")}</li>}</ul>
        </Panel>
        <PlaceholderPanel status="C" title={tx("SLA policy", "SLA নীতি")} note={tx(`Response targets are not set in the SRS (TBD-08). Working assumption: urgent ${SLA_HOURS.urgent}h, high ${SLA_HOURS.high}h, normal ${SLA_HOURS.normal}h, low ${SLA_HOURS.low}h.`, `SRS-এ সাড়ার লক্ষ্যমাত্রা নেই (TBD-08)। কার্যকর অনুমান: জরুরি ${num(SLA_HOURS.urgent)}ঘ, বেশি ${num(SLA_HOURS.high)}ঘ, সাধারণ ${num(SLA_HOURS.normal)}ঘ, কম ${num(SLA_HOURS.low)}ঘ।`)} />
      </div>
      <FnFooter id="D14" />
    </div>
  );
}
