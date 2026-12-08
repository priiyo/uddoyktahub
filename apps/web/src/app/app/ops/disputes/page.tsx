"use client";
import { useState } from "react";
import Link from "next/link";
import { MessageSquarePlus, Scale } from "lucide-react";
import { useApp } from "@/store";
import { syncOps, useServerSync } from "@/services/server-sync";
import { useI18n, Code } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader, KeyValue } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { Field, Input } from "@/components/ui/form";
import { StatusBadge, statusLabel } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { Timeline } from "@/components/shared/timeline";
import { DecisionDialog } from "@/components/shared/decision-dialog";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { disputeNote, resolveDispute } from "@/services/ops";
import { isReadOnly } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { disputeReplyDays, disputeWindowDays, sellerReplyBy } from "@/services/policy";

/** X-04 Dispute handling (FR-ORD-010, WF-09). Resolution for the buyer creates a refund request for Finance; it never moves money itself. */
export default function Disputes() {
  const { tx, L, bdt, rel, dateTime, lang } = useI18n();
  const { role } = useSession();
  const st = useApp();
  useServerSync(syncOps, []);
  // Support sees disputes/complaints to route escalations (App F D14); decisions stay with Operations (UC-10).
  const ro = isReadOnly(role) || role === "SUP";
  const [tab, setTab] = useState<"open" | "done">("open");
  const [sel, setSel] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [res, setRes] = useState<"resolved_buyer" | "resolved_seller" | null>(null);
  const [amt, setAmt] = useState(0);
  const rows = st.disputes.filter((d) => (tab === "open" ? d.status === "open" || d.status === "investigating" : !(d.status === "open" || d.status === "investigating"))).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const d = rows.find((x) => x.id === sel) ?? rows[0];
  const o = d ? st.orders.find((x) => x.id === d.orderId) : undefined;
  const name = (id?: string) => (id ? st.users.find((u) => u.id === id)?.name ?? id : "—");
  const thread = o ? st.threads.find((t) => t.orderId === o.id) : undefined;
  return (
    <div>
      <PageHeader title={tx("Disputes", "বিরোধ")} subtitle={tx("Hear both sides, check the order record, then decide.", "দুই পক্ষ শুনুন, অর্ডারের রেকর্ড দেখুন, তারপর সিদ্ধান্ত নিন।")} />
      <Tabs id="dsp" value={tab} onChange={(t) => { setTab(t); setSel(null); }} tabs={[{ value: "open", label: tx("Open", "খোলা"), count: st.disputes.filter((x) => x.status === "open" || x.status === "investigating").length }, { value: "done", label: tx("Resolved", "নিষ্পত্তি") }]} />
      {rows.length === 0 || !d || !o ? <EmptyState title={tx("No disputes here", "এখানে কোনো বিরোধ নেই")} /> : (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[300px_1fr]">
          <ul className="space-y-2">{rows.map((x) => <li key={x.id}><button onClick={() => setSel(x.id)} className={cn("w-full rounded-lg border p-3 text-left", d.id === x.id ? "border-brand-500 bg-brand-50/50" : "border-line bg-surface hover:bg-ink-50")}><div className="flex items-center justify-between gap-2"><b className="text-[13.5px] font-medium text-ink-900">{<Code v={x.code} />}</b><StatusBadge status={x.status} /></div><p className="text-[12.5px] text-ink-600">{x.reason}</p><p className="text-[12px] text-ink-400">{rel(x.createdAt)}</p>{(x.status === "open" || x.status === "investigating") && !x.sellerRespondedAt && Date.now() > sellerReplyBy(x).getTime() && <span className="mt-1 inline-block rounded bg-danger-50 px-1.5 text-[11px] font-semibold text-danger-700">{tx("Seller reply overdue", "বিক্রেতার উত্তর বিলম্বিত")}</span>}</button></li>)}</ul>
          <div className="space-y-4">
            <Card className="p-5">
              <div className="flex flex-wrap items-center gap-2"><Scale className="h-5 w-5 text-ink-500" /><p className="text-[17px] font-semibold text-ink-900">{<Code v={d.code} />} · {d.reason}</p><StatusBadge status={d.status} /></div>
              <p className="mt-2 text-[13.5px] text-ink-700">“{d.detail}”</p>
              <div className="mt-4"><KeyValue cols={3} items={[
                { k: tx("Order", "অর্ডার"), v: <Link className="text-brand-700 hover:underline" href={`/app/orders/${o.id}`}>{<Code v={o.code} />}</Link> },
                { k: tx("Amount", "পরিমাণ"), v: bdt(o.amount) },
                { k: tx("Raised by", "উত্থাপনকারী"), v: name(d.raisedBy) },
                { k: tx("Buyer", "ক্রেতা"), v: name(o.buyerId) },
                { k: tx("Seller", "বিক্রেতা"), v: name(o.sellerId) },
                { k: tx("Assignee", "দায়িত্বপ্রাপ্ত"), v: name(d.assignee) },
                { k: tx("Seller reply", "বিক্রেতার উত্তর"), v: <span data-testid="ops-reply-status">{d.sellerRespondedAt ? tx(`Replied ${dateTime(d.sellerRespondedAt)}`, `উত্তর ${dateTime(d.sellerRespondedAt)}`) : Date.now() > sellerReplyBy(d).getTime() ? <span className="text-danger-700">{tx(`Overdue since ${dateTime(sellerReplyBy(d).toISOString())}`, `${dateTime(sellerReplyBy(d).toISOString())} থেকে বিলম্বিত`)}</span> : tx(`Due by ${dateTime(sellerReplyBy(d).toISOString())}`, `${dateTime(sellerReplyBy(d).toISOString())}-এর মধ্যে`)}</span> },
              ]} /></div>
            </Card>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Card className="p-5"><p className="mb-3 font-semibold text-ink-900">{tx("Order record", "অর্ডারের রেকর্ড")}</p><Timeline items={o.timeline.map((t, i) => ({ state: t.status === "disputed" ? "error" as const : i === o.timeline.length - 1 ? "current" as const : "done" as const, title: t.status === "note" ? tx("Note", "নোট") : statusLabel(t.status, lang), meta: `${dateTime(t.at)} · ${t.by === "SYSTEM" ? "SYSTEM" : name(t.by)}`, body: t.note }))} /><p className="mt-3 text-[12px] text-ink-500">{L(o.title)}{thread ? tx(` · ${thread.messages.length} messages in order chat`, ` · অর্ডার চ্যাটে ${thread.messages.length}টি বার্তা`) : ""}</p></Card>
              <Card className="p-5">
                <p className="mb-3 font-semibold text-ink-900">{tx("Case notes", "কেস নোট")}</p>
                {d.notes.length === 0 ? <p className="text-[13px] text-ink-500">{tx("No notes yet.", "এখনো নোট নেই।")}</p> : <ul className="space-y-2">{d.notes.map((n, i) => <li key={i} className="rounded-md bg-ink-50 px-3 py-2 text-[13px]"><p className="text-ink-800">{n.text}</p><p className="text-[11.5px] text-ink-400">{name(n.by)} · {rel(n.at)}</p></li>)}</ul>}
                {!ro && (d.status === "open" || d.status === "investigating") && <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (note.trim().length < 3) return; disputeNote(d.id, note.trim()); setNote(""); toast.success(tx("Note added", "নোট যোগ হয়েছে")); }}><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={tx("Add a case note…", "কেস নোট লিখুন…")} aria-label={tx("Case note", "কেস নোট")} /><Button type="submit" variant="secondary" aria-label={tx("Add note", "নোট যোগ")}><MessageSquarePlus className="h-4 w-4" /></Button></form>}
              </Card>
            </div>
            {!ro && (d.status === "open" || d.status === "investigating") && (
              <Card className="flex flex-wrap items-center justify-end gap-2 p-4">
                <p className="mr-auto text-[13px] text-ink-600">{tx("Decide when you have heard both sides.", "দুই পক্ষ শোনার পর সিদ্ধান্ত নিন।")}</p>
                <Button variant="secondary" onClick={() => setRes("resolved_seller")}>{tx("Resolve for seller", "বিক্রেতার পক্ষে")}</Button>
                <Button onClick={() => { setRes("resolved_buyer"); setAmt(o.amount); }}>{tx("Resolve for buyer (refund)", "ক্রেতার পক্ষে (রিফান্ড)")}</Button>
              </Card>
            )}
            <SimNotice>{tx(`Time limits decided by the project owner (08 Dec 2026): a dispute can be opened until ${disputeWindowDays()} days after delivery, and the seller must reply within ${disputeReplyDays()} days. Evidence rules and the decision itself stay with operations.`, `প্রকল্প মালিকের সিদ্ধান্ত (০৮ ডিসেম্বর ২০২৬): ডেলিভারির ${disputeWindowDays()} দিন পর্যন্ত বিরোধ খোলা যায়, এবং বিক্রেতাকে ${disputeReplyDays()} দিনের মধ্যে উত্তর দিতে হয়। প্রমাণের নিয়ম ও সিদ্ধান্ত অপারেশনসের।`)}</SimNotice>
          </div>
        </div>
      )}
      <DecisionDialog open={!!res} onClose={() => setRes(null)} title={res === "resolved_buyer" ? tx("Resolve for buyer", "ক্রেতার পক্ষে নিষ্পত্তি") : tx("Resolve for seller", "বিক্রেতার পক্ষে নিষ্পত্তি")} description={res === "resolved_buyer" ? tx("A refund request goes to Finance. A different finance user must approve it.", "রিফান্ড অনুরোধ ফাইন্যান্সে যাবে। অন্য একজন ফাইন্যান্স ব্যবহারকারীকে অনুমোদন দিতে হবে।") : tx("The order is marked completed.", "অর্ডার সম্পন্ন হিসেবে চিহ্নিত হবে।")} confirm={tx("Resolve", "নিষ্পত্তি")}
        onConfirm={(n) => { if (res === "resolved_buyer" && amt < 1) { toast.error(tx("Enter a refund amount of at least ৳1", "অন্তত ৳১ রিফান্ডের পরিমাণ দিন")); return; } if (d && res) { resolveDispute(d.id, res, n, res === "resolved_buyer" ? amt : undefined); toast.success(tx("Dispute resolved", "বিরোধ নিষ্পত্তি হয়েছে")); } setRes(null); setSel(null); }}>
        {res === "resolved_buyer" && o && <Field label={tx("Refund amount (৳)", "রিফান্ডের পরিমাণ (৳)")} hint={tx(`Up to ${bdt(o.amount)}`, `সর্বোচ্চ ${bdt(o.amount)}`)}><Input type="number" min={1} max={o.amount} value={amt} onChange={(e) => setAmt(Math.max(0, Math.min(o.amount, Math.round(Number(e.target.value)) || 0)))} /></Field>}
      </DecisionDialog>
    </div>
  );
}
