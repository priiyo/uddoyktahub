"use client";
import Link from "next/link";
import { AlarmClock, CheckCircle2, Flag, LifeBuoy, Scale } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status";
import { Donut, Legend } from "@/components/charts";
import { SLA_HOURS } from "@/services/support";

/** D14 Customer Support: tickets (A), disputes (A), complaints (A), SLA (C, TBD-08), resolution (A). */
export default function SupportHome() {
  const { tx, num, rel, pct } = useI18n();
  const st = useApp();
  const active = st.tickets.filter((t) => t.status === "open" || t.status === "pending");
  const breached = active.filter((t) => new Date(t.slaDueAt).getTime() < Date.now());
  const resolved = st.tickets.filter((t) => t.status === "resolved" || t.status === "closed");
  const disputes = st.disputes.filter((d) => d.status === "open" || d.status === "investigating");
  const complaints = st.moderation.filter((m) => m.kind === "report" && m.status === "pending");
  const cats = ["order", "payment", "course", "account", "technical", "other"] as const;
  const colors = ["#1d7a65", "#2563a8", "#c98a1b", "#7a4800", "#8a8fa3", "#434a60"];
  const catLabel: Record<string, string> = { order: tx("Order", "অর্ডার"), payment: tx("Payment", "পেমেন্ট"), course: tx("Course", "কোর্স"), account: tx("Account", "অ্যাকাউন্ট"), technical: tx("Technical", "প্রযুক্তিগত"), other: tx("Other", "অন্যান্য") };
  const data = cats.map((c, i) => ({ label: catLabel[c], value: st.tickets.filter((t) => t.category === c).length, color: colors[i] })).filter((d) => d.value);
  return (
    <div>
      <DashHeader id="D14" subtitle={tx("Tickets, disputes and complaints in one view.", "টিকিট, বিরোধ ও অভিযোগ এক নজরে।")} />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Open tickets", "খোলা টিকিট")} value={active.length} format={num} icon={<LifeBuoy />} />
        <StatCard label={tx("Past SLA", "SLA অতিক্রান্ত")} value={breached.length} format={num} icon={<AlarmClock />} tone="#b42318" hint={tx("targets are assumptions", "লক্ষ্যমাত্রা অনুমান")} />
        <StatCard label={tx("Resolution rate", "সমাধানের হার")} value={st.tickets.length ? resolved.length / st.tickets.length : 0} format={(n) => pct(n)} icon={<CheckCircle2 />} tone="#16794a" />
        <StatCard label={tx("Disputes + complaints", "বিরোধ + অভিযোগ")} value={disputes.length + complaints.length} format={num} icon={<Scale />} tone="#9a5b00" />
      </Stagger>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={tx("Tickets needing a reply", "উত্তর বাকি টিকিট")} action={<Link href="/app/support/console" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("Open console", "কনসোল খুলুন")}</Link>} />
          <ul className="divide-y divide-line">{active.sort((a, b) => a.slaDueAt.localeCompare(b.slaDueAt)).map((t) => <li key={t.id}><Link href={`/app/support/console?t=${t.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-ink-50/60"><StatusBadge status={t.priority} /><span className="min-w-0 flex-1 truncate text-[13.5px] text-ink-900">{t.subject}</span><span className={`text-[12px] ${new Date(t.slaDueAt).getTime() < Date.now() ? "font-medium text-danger-600" : "text-ink-400"}`}>{rel(t.slaDueAt)}</span></Link></li>)}</ul>
        </Card>
        <Card className="p-5"><p className="font-semibold text-ink-900">{tx("Tickets by topic", "বিষয় অনুযায়ী টিকিট")}</p><div className="mt-3 flex justify-center"><Donut data={data} center={<span className="text-[12px] text-ink-500">{num(st.tickets.length)}</span>} /></div><div className="mt-3"><Legend items={data.map((d) => ({ label: d.label, value: num(d.value), color: d.color }))} /></div></Card>
      </div>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        <Card><CardHeader title={tx("Disputes", "বিরোধ")} action={<Link href="/app/ops/disputes" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("Open", "খুলুন")}</Link>} /><ul className="divide-y divide-line">{disputes.map((d) => <li key={d.id} className="flex items-center gap-2 px-5 py-2.5 text-[13px]"><span className="flex-1">{d.code} · {d.reason}</span><StatusBadge status={d.status} /></li>)}{disputes.length === 0 && <li className="px-5 pb-4 text-[13px] text-ink-500">{tx("None open", "খোলা নেই")}</li>}</ul></Card>
        <Card><CardHeader title={tx("Complaints", "অভিযোগ")} action={<Link href="/app/ops/reports" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("Open", "খুলুন")}</Link>} /><ul className="divide-y divide-line">{complaints.map((m) => <li key={m.id} className="flex items-center gap-2 px-5 py-2.5 text-[13px]"><Flag className="h-3.5 w-3.5 text-danger-600" /><span className="flex-1 truncate">{m.title}</span></li>)}{complaints.length === 0 && <li className="px-5 pb-4 text-[13px] text-ink-500">{tx("None open", "খোলা নেই")}</li>}</ul></Card>
        <PlaceholderPanel status="C" title={tx("SLA policy", "SLA নীতি")} note={tx(`Response targets are not set in the SRS (TBD-08). Working assumption: urgent ${SLA_HOURS.urgent}h, high ${SLA_HOURS.high}h, normal ${SLA_HOURS.normal}h, low ${SLA_HOURS.low}h.`, `SRS-এ সাড়ার লক্ষ্যমাত্রা নেই (TBD-08)। কার্যকর অনুমান: জরুরি ${num(SLA_HOURS.urgent)}ঘ, বেশি ${num(SLA_HOURS.high)}ঘ, সাধারণ ${num(SLA_HOURS.normal)}ঘ, কম ${num(SLA_HOURS.low)}ঘ।`)} />
      </div>
    </div>
  );
}
