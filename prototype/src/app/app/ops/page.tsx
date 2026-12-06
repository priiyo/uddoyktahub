"use client";
import Link from "next/link";
import { BadgeCheck, Flag, Scale, ShieldCheck, Timer } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status";
import { HBars } from "@/components/charts";
import { isPaidOrder } from "@/services/metrics";

/** D02 Admin & Operations: approvals (A), moderation (A), complaints (A), service monitoring (C). */
export default function OpsHome() {
  const { tx, L, num, rel } = useI18n();
  const st = useApp();
  const ver = st.verifications.filter((v) => v.status === "pending" || v.status === "info_requested");
  const mod = st.moderation.filter((m) => m.status === "pending" && m.kind !== "report");
  const rep = st.moderation.filter((m) => m.status === "pending" && m.kind === "report");
  const dsp = st.disputes.filter((d) => d.status === "open" || d.status === "investigating");
  const oldest = [...ver.map((v) => v.submittedAt), ...mod.map((m) => m.createdAt)].sort()[0];
  const ageH = oldest ? Math.round((Date.now() - new Date(oldest).getTime()) / 36e5) : 0;
  const queue = [
    ...ver.map((v) => ({ k: "v" + v.id, href: "/app/ops/verifications", kind: tx("Verification", "যাচাই"), title: v.subjectType === "org" ? L(st.orgs.find((o) => o.id === v.subjectId)?.name ?? { en: v.subjectId, bn: v.subjectId }) : st.users.find((u) => u.id === v.subjectId)?.name ?? v.subjectId, at: v.submittedAt, status: v.status })),
    ...mod.map((m) => ({ k: "m" + m.id, href: "/app/ops/moderation", kind: m.kind === "offer" ? tx("Offer", "অফার") : m.kind === "review" ? tx("Review", "রিভিউ") : tx("Listing", "লিস্টিং"), title: m.title, at: m.createdAt, status: m.status })),
    ...rep.map((m) => ({ k: "r" + m.id, href: "/app/ops/reports", kind: tx("Report", "রিপোর্ট"), title: m.title, at: m.createdAt, status: m.status })),
    ...dsp.map((d) => ({ k: "d" + d.id, href: "/app/ops/disputes", kind: tx("Dispute", "বিরোধ"), title: `${d.code} · ${d.reason}`, at: d.createdAt, status: d.status })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const byCat = st.categories.map((c) => ({ label: L(c.name), value: st.listings.filter((l) => l.category === c.id && l.status === "published").length })).filter((x) => x.value).sort((a, b) => b.value - a.value).slice(0, 6);
  const paid = st.orders.filter((o) => isPaidOrder(o.status)).length;
  return (
    <div>
      <DashHeader id="D02" subtitle={tx("Keep the marketplace trustworthy: verify, moderate, handle reports and disputes.", "মার্কেটপ্লেস বিশ্বাসযোগ্য রাখুন: যাচাই, মডারেশন, রিপোর্ট ও বিরোধ সামলান।")} />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Verifications waiting", "যাচাই অপেক্ষমাণ")} value={ver.length} format={num} icon={<BadgeCheck />} />
        <StatCard label={tx("Moderation queue", "মডারেশন সারি")} value={mod.length} format={num} icon={<ShieldCheck />} tone="#2563a8" />
        <StatCard label={tx("Reports and complaints", "রিপোর্ট ও অভিযোগ")} value={rep.length} format={num} icon={<Flag />} tone="#b42318" />
        <StatCard label={tx("Open disputes", "খোলা বিরোধ")} value={dsp.length} format={num} icon={<Scale />} tone="#9a5b00" hint={tx(`oldest item ${ageH}h`, `সবচেয়ে পুরোনো ${num(ageH)} ঘণ্টা`)} />
      </Stagger>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={tx("Work queue, oldest first", "কাজের সারি, পুরোনো আগে")} />
          {queue.length === 0 ? <p className="px-5 pb-5 text-[13px] text-ink-500">{tx("All clear.", "সব পরিষ্কার।")}</p> : <ul className="divide-y divide-line">{queue.slice(0, 10).map((q) => <li key={q.k}><Link href={q.href} className="flex items-center gap-3 px-5 py-2.5 hover:bg-ink-50/60"><span className="w-20 shrink-0 text-[11.5px] font-semibold text-ink-500 uppercase">{q.kind}</span><span className="min-w-0 flex-1 truncate text-[13.5px] text-ink-900">{q.title}</span><span className="hidden text-[12px] text-ink-400 sm:block">{rel(q.at)}</span><StatusBadge status={q.status} /></Link></li>)}</ul>}
        </Card>
        <Card className="p-5">
          <p className="font-semibold text-ink-900">{tx("Live listings by category", "ক্যাটাগরি অনুযায়ী সক্রিয় লিস্টিং")}</p>
          <div className="mt-3"><HBars items={byCat} format={num} /></div>
          <p className="mt-4 text-[12.5px] text-ink-500">{tx(`${paid} paid orders in the system · ${st.listings.filter((l) => l.status === "pending").length} listings in review`, `সিস্টেমে ${num(paid)}টি পরিশোধিত অর্ডার · ${num(st.listings.filter((l) => l.status === "pending").length)}টি লিস্টিং পর্যালোচনায়`)}</p>
        </Card>
      </div>
      <div className="mt-5"><PlaceholderPanel status="C" title={tx("Service monitoring", "সেবা পর্যবেক্ষণ")} note={tx("Uptime and response-time monitoring needs real infrastructure. UI placeholder; see integrations health for simulated provider status.", "আপটাইম ও রেসপন্স-টাইম পর্যবেক্ষণে আসল অবকাঠামো দরকার। UI প্লেসহোল্ডার; সিমুলেটেড প্রোভাইডার অবস্থার জন্য ইন্টিগ্রেশন হেলথ দেখুন।")}><span className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-500"><Timer className="h-4 w-4" />{tx("Target SLA for first response: pending TBD-08", "প্রথম সাড়ার লক্ষ্য SLA: TBD-08 বাকি")}</span></PlaceholderPanel></div>
    </div>
  );
}
