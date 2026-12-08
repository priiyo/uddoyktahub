"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, BadgeCheck, Flag, Scale, ShieldCheck, Timer } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { PlaceholderPanel } from "@/components/shared/dashboard";
import { isPaidOrder } from "@/services/metrics";
import { EntHero, Panel, FnFooter, ghostOnDark, EASE } from "@/components/ent/kit";
import { Bars, linkCls } from "./bits";

const H = 36e5;
const ageTone = (at: string) => { const h = (Date.now() - new Date(at).getTime()) / H; return h < 24 ? "bg-mint-400" : h < 72 ? "bg-gold-400" : "bg-[#ff8a7a]"; };

/** D02 Admin & Operations: approvals (A), moderation (A), complaints (A), service monitoring (C). */
export function OpsHome() {
  const { tx, L, num, rel } = useI18n();
  const st = useApp();
  const reduce = useReducedMotion();
  const ver = st.verifications.filter((v) => v.status === "pending" || v.status === "info_requested");
  const mod = st.moderation.filter((m) => m.status === "pending" && m.kind !== "report");
  const rep = st.moderation.filter((m) => m.status === "pending" && m.kind === "report");
  const dsp = st.disputes.filter((d) => d.status === "open" || d.status === "investigating");
  const oldest = [...ver.map((v) => v.submittedAt), ...mod.map((m) => m.createdAt)].sort()[0];
  const ageH = oldest ? Math.round((Date.now() - new Date(oldest).getTime()) / H) : 0;
  const lanes = [
    { k: "v", l: tx("Verifications", "যাচাই"), icon: BadgeCheck, href: "/app/ops/verifications", at: ver.map((v) => v.submittedAt), c: "#1d7340" },
    { k: "m", l: tx("Moderation", "মডারেশন"), icon: ShieldCheck, href: "/app/ops/moderation", at: mod.map((m) => m.createdAt), c: "#2563a8" },
    { k: "r", l: tx("Reports", "রিপোর্ট"), icon: Flag, href: "/app/ops/reports", at: rep.map((m) => m.createdAt), c: "#b42318" },
    { k: "d", l: tx("Disputes", "বিরোধ"), icon: Scale, href: "/app/ops/disputes", at: dsp.map((d) => d.createdAt), c: "#9a5b00" },
  ];
  const queue = [
    ...ver.map((v) => ({ k: "v" + v.id, lane: 0, href: "/app/ops/verifications", kind: tx("Verification", "যাচাই"), title: v.subjectType === "org" ? L(st.orgs.find((o) => o.id === v.subjectId)?.name ?? { en: v.subjectId, bn: v.subjectId }) : st.users.find((u) => u.id === v.subjectId)?.name ?? v.subjectId, at: v.submittedAt, status: v.status })),
    ...mod.map((m) => ({ k: "m" + m.id, lane: 1, href: "/app/ops/moderation", kind: m.kind === "offer" ? tx("Offer", "অফার") : m.kind === "review" ? tx("Review", "রিভিউ") : tx("Listing", "লিস্টিং"), title: m.title, at: m.createdAt, status: m.status })),
    ...rep.map((m) => ({ k: "r" + m.id, lane: 2, href: "/app/ops/reports", kind: tx("Report", "রিপোর্ট"), title: m.title, at: m.createdAt, status: m.status })),
    ...dsp.map((d) => ({ k: "d" + d.id, lane: 3, href: "/app/ops/disputes", kind: tx("Dispute", "বিরোধ"), title: `${d.code} · ${d.reason}`, at: d.createdAt, status: d.status })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const byCat = st.categories.map((c) => ({ label: L(c.name), value: st.listings.filter((l) => l.category === c.id && l.status === "published").length })).filter((x) => x.value).sort((a, b) => b.value - a.value).slice(0, 6);
  const paid = st.orders.filter((o) => isPaidOrder(o.status)).length;
  const inReview = st.listings.filter((l) => l.status === "pending").length;
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold">D02</span>{tx("Marketplace operations", "মার্কেটপ্লেস অপারেশন")}</span>}
        title={queue.length ? tx(`${queue.length} item${queue.length === 1 ? "" : "s"} waiting in the queue`, `সারিতে ${num(queue.length)}টি কাজ অপেক্ষায়`) : tx("The queue is clear", "সারি পরিষ্কার")}
        sub={queue.length ? tx(`Oldest item has waited ${ageH} hours. Verify, moderate, handle reports and disputes.`, `সবচেয়ে পুরোনো কাজ ${num(ageH)} ঘণ্টা অপেক্ষায়। যাচাই, মডারেশন, রিপোর্ট ও বিরোধ সামলান।`) : tx("Verify, moderate, handle reports and disputes.", "যাচাই, মডারেশন, রিপোর্ট ও বিরোধ সামলান।")}
        actions={<><Link href={queue[0]?.href ?? "/app/ops/verifications"}><Button variant="lime">{tx("Start with the oldest", "পুরোনোটি দিয়ে শুরু")}<ArrowRight className="h-4 w-4" /></Button></Link><Link href="/app/ops/disputes"><Button variant="ghost" className={ghostOnDark}><Scale className="h-4 w-4" />{tx("Disputes", "বিরোধ")}</Button></Link></>}
        art={
          <div className="ml-auto max-w-[400px] rounded-2xl border border-white/10 bg-white/[0.05] p-4">
            <div className="flex items-center justify-between text-[11px] text-white/55"><span>{tx("Queue by age", "বয়স অনুযায়ী সারি")}</span><span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-mint-400" />{tx("<1d", "<১দি")}<i className="h-2 w-2 rounded-full bg-gold-400" />{tx("1-3d", "১-৩দি")}<i className="h-2 w-2 rounded-full bg-[#ff8a7a]" />{tx(">3d", ">৩দি")}</span></div>
            <ul className="mt-3 space-y-2.5">
              {lanes.map((ln, li) => (
                <li key={ln.k}><Link href={ln.href} className="flex items-center gap-3 rounded-xl px-1 py-0.5 hover:bg-white/[0.04]">
                  <ln.icon className="h-4 w-4 shrink-0 text-white/60" />
                  <span className="w-24 shrink-0 truncate text-[12.5px] text-white/80">{ln.l}</span>
                  <span className="flex min-w-0 flex-1 flex-wrap gap-1">{ln.at.length ? ln.at.sort().map((a, i) => <motion.i key={i} initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + li * 0.1 + i * 0.05, duration: 0.4, ease: EASE }} className={`h-3 w-3 rounded-[4px] ${ageTone(a)}`} />) : <span className="text-[11px] text-white/35">{tx("none", "নেই")}</span>}</span>
                  <b className="w-6 text-right text-[14px] font-semibold tabular">{num(ln.at.length)}</b>
                </Link></li>
              ))}
            </ul>
          </div>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel icon="list" tone="#0f5c4d" title={tx("Work queue, oldest first", "কাজের সারি, পুরোনো আগে")} sub={tx(`${queue.length} items`, `${num(queue.length)}টি কাজ`)}>
          {queue.length === 0 ? <p className="text-[13px] text-ink-500">{tx("All clear.", "সব পরিষ্কার।")}</p> : (
            <ul className="-mx-2 space-y-1">
              {queue.slice(0, 10).map((q) => (
                <li key={q.k}><Link href={q.href} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-ink-50">
                  <span className={`h-9 w-1 shrink-0 rounded-full ${ageTone(q.at).replace("bg-[#ff8a7a]", "bg-danger-600")}`} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-medium text-ink-900">{q.title}</span><span className="flex items-center gap-1.5 text-[11.5px] text-ink-500"><i className="h-1.5 w-1.5 rounded-full" style={{ background: lanes[q.lane].c }} />{q.kind} · {rel(q.at)}</span></span>
                  <StatusBadge status={q.status} />
                </Link></li>
              ))}
            </ul>
          )}
        </Panel>
        <div className="space-y-5">
          <Panel icon="tag" tone="#1d7340" title={tx("Live listings by category", "ক্যাটাগরি অনুযায়ী সক্রিয় লিস্টিং")} delay={0.05}>
            <Bars items={byCat} format={num} />
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-ink-50 p-3"><p className="text-[18px] font-semibold tabular text-ink-900">{num(paid)}</p><p className="text-[11.5px] text-ink-500">{tx("paid orders", "পরিশোধিত অর্ডার")}</p></div>
              <Link href="/app/ops/moderation" className="rounded-xl bg-ink-50 p-3 hover:bg-ink-100"><p className="text-[18px] font-semibold tabular text-ink-900">{num(inReview)}</p><p className="text-[11.5px] text-ink-500">{tx("listings in review", "লিস্টিং পর্যালোচনায়")}</p></Link>
            </div>
          </Panel>
        </div>
      </div>

      <div className="mt-5"><PlaceholderPanel status="C" title={tx("Service monitoring", "সেবা পর্যবেক্ষণ")} note={tx("Uptime and response-time monitoring needs real infrastructure. UI placeholder; see integrations health for simulated provider status.", "আপটাইম ও রেসপন্স-টাইম পর্যবেক্ষণে আসল অবকাঠামো দরকার। UI প্লেসহোল্ডার; সিমুলেটেড প্রোভাইডার অবস্থার জন্য ইন্টিগ্রেশন হেলথ দেখুন।")}><span className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-500"><Timer className="h-4 w-4" />{tx("Target SLA for first response: pending TBD-08", "প্রথম সাড়ার লক্ষ্য SLA: TBD-08 বাকি")}</span></PlaceholderPanel></div>
      <FnFooter id="D02" />
    </div>
  );
}
