"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Scale } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, RadioCards, Textarea } from "@/components/ui/form";
import { FileDrop } from "@/components/shared/file-drop";
import { EmptyState } from "@/components/ui/empty";
import { StatusBadge } from "@/components/shared/status";
import { Timeline } from "@/components/shared/timeline";
import { toast } from "@/components/ui/toast";
import { raiseDispute } from "@/services/market";
import { isServerId, serverError, serverOpenDispute, syncOrders, useServerSync } from "@/services/server-sync";
import { canOpenDispute, disputeReplyDays, disputeWindowDays, disputeWindowEnd, respondToDispute, sellerReplyBy } from "@/services/policy";

/** Q-09 Raise or view a dispute (FR-ORD-012). */
export default function DisputePage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { tx, dateTime } = useI18n();
  const { user } = useSession();
  const router = useRouter();
  const st = useApp();
  const o = st.orders.find((x) => x.id === orderId);
  const [reason, setReason] = useState("not_delivered");
  const [detail, setDetail] = useState("");
  const [files, setFiles] = useState<string[]>([]);
  const [err, setErr] = useState<string | false>(false);
  const [reply, setReply] = useState("");
  const [replyErr, setReplyErr] = useState<string | false>(false);
  useServerSync(syncOrders, [orderId]);
  if (!o) return <EmptyState title={tx("Order not found", "অর্ডার পাওয়া যায়নি")} />;
  const d = st.disputes.find((x) => x.orderId === o.id);
  const party = user?.id === o.buyerId || user?.id === o.sellerId;
  if (d) return (
    <div className="mx-auto max-w-2xl">
      <PageHeader crumbs={[{ label: tx("Orders", "অর্ডার"), href: "/app/orders" }, { label: o.code, href: `/app/orders/${o.id}` }, { label: d.code }]} title={tx("Dispute", "বিরোধ")} meta={<StatusBadge status={d.status} />} />
      {(d.status === "open" || d.status === "investigating") && (() => {
        const due = sellerReplyBy(d);
        const late = !d.sellerRespondedAt && Date.now() > due.getTime();
        return <div data-testid="reply-deadline" className={"mb-4 rounded-lg px-4 py-3 text-[13.5px] " + (d.sellerRespondedAt ? "bg-brand-50 text-brand-800" : late ? "bg-danger-50 text-danger-700" : "bg-warning-50 text-warning-700")}>
          {d.sellerRespondedAt ? tx(`The seller replied on ${dateTime(d.sellerRespondedAt)}. Marketplace operations will decide.`, `বিক্রেতা ${dateTime(d.sellerRespondedAt)}-এ উত্তর দিয়েছেন। মার্কেটপ্লেস অপারেশনস সিদ্ধান্ত নেবে।`)
            : late ? tx(`The seller did not reply by ${dateTime(due.toISOString())} (${disputeReplyDays()} days). Operations have been alerted.`, `বিক্রেতা ${dateTime(due.toISOString())}-এর মধ্যে (${disputeReplyDays()} দিন) উত্তর দেননি। অপারেশনসকে জানানো হয়েছে।`)
            : tx(`The seller must reply by ${dateTime(due.toISOString())} (${disputeReplyDays()} days after the dispute opened).`, `বিক্রেতাকে ${dateTime(due.toISOString())}-এর মধ্যে (বিরোধ খোলার ${disputeReplyDays()} দিনের মধ্যে) উত্তর দিতে হবে।`)}
        </div>;
      })()}
      <Card className="p-5"><p className="font-semibold">{d.reason}</p><p className="mt-1 text-[13.5px] text-ink-600">{d.detail}</p>
        <div className="mt-5"><Timeline items={[{ title: tx("Dispute opened", "বিরোধ খোলা হয়েছে"), meta: dateTime(d.createdAt), state: "done" }, ...d.notes.map((n) => ({ title: st.users.find((u) => u.id === n.by)?.name ?? n.by, meta: dateTime(n.at), body: n.text, state: "done" as const })), { title: d.status.startsWith("resolved") || d.status === "closed" ? tx("Resolved", "সমাধান হয়েছে") : tx("Under review by marketplace operations", "মার্কেটপ্লেস অপারেশনসের পর্যালোচনায়"), state: d.status.startsWith("resolved") || d.status === "closed" ? "done" : "current" }]} /></div>
      </Card>
      {user?.id === o.sellerId && (d.status === "open" || d.status === "investigating") && (
        <Card className="mt-4 space-y-3 p-5">
          <p className="font-semibold">{d.sellerRespondedAt ? tx("Add to your reply", "আপনার উত্তরে যোগ করুন") : tx("Your reply", "আপনার উত্তর")}</p>
          <Field label={tx("Your side of what happened", "কী হয়েছে, আপনার দিক থেকে")} required error={replyErr}><Textarea rows={4} value={reply} onChange={(e) => setReply(e.target.value)} /></Field>
          <div className="flex justify-end"><Button onClick={() => {
            if (reply.trim().length < 10) return setReplyErr(tx("Write at least 10 characters.", "অন্তত ১০ অক্ষর লিখুন।"));
            try { respondToDispute(d.id, reply.trim()); } catch { return toast.error(tx("You can't reply to this dispute", "এই বিরোধে উত্তর দিতে পারবেন না")); }
            setReply(""); setReplyErr(false); toast.success(tx("Reply sent to marketplace operations", "উত্তর মার্কেটপ্লেস অপারেশনসে পাঠানো হয়েছে"));
          }}>{tx("Send reply", "উত্তর পাঠান")}</Button></div>
        </Card>
      )}
    </div>
  );
  if (!party) return <EmptyState kind="lock" title={tx("Only the buyer or seller can open a dispute", "শুধু ক্রেতা বা বিক্রেতা বিরোধ খুলতে পারেন")} />;
  const can = canOpenDispute(o);
  const dwe = disputeWindowEnd(o);
  if (!can.ok) return <EmptyState kind="lock" title={can.reason === "window" ? tx("The dispute window has closed", "বিরোধের সময়সীমা শেষ") : tx("A dispute can't be opened for this order", "এই অর্ডারে বিরোধ খোলা যাবে না")} body={can.reason === "window" && dwe ? tx(`Disputes can be opened until ${disputeWindowDays()} days after delivery. For this order that was ${dateTime(dwe.toISOString())}. You can still contact support.`, `ডেলিভারির ${disputeWindowDays()} দিন পর্যন্ত বিরোধ খোলা যায়। এই অর্ডারে তা ছিল ${dateTime(dwe.toISOString())}। আপনি এখনো সাপোর্টে যোগাযোগ করতে পারেন।`) : undefined} action={<Link href={`/app/orders/${o.id}`}><Button size="sm">{tx("Back to order", "অর্ডারে ফিরুন")}</Button></Link>} />;
  async function submit() {
    if (detail.trim().length < 20) return setErr(tx("Describe what happened in at least 20 characters.", "অন্তত ২০ অক্ষরে কী হয়েছে লিখুন।"));
    const label: Record<string, string> = { not_delivered: "Not delivered on time", quality: "Not as described", unresponsive: "Other side not responding", payment: "Payment problem" };
    let code: string;
    try { code = isServerId(o!.id) ? await serverOpenDispute(o!.id, reason, detail.trim() + (files.length ? `\nEvidence: ${files.join(", ")}` : "")) : raiseDispute(o!.id, label[reason] ?? reason, detail.trim() + (files.length ? `\nEvidence: ${files.join(", ")}` : "")); }
    catch (e) { const srv = serverError(e); if (srv) return toast.error(srv); return toast.error((e as Error).message === "DISPUTE_WINDOW_CLOSED" ? tx("The dispute window has closed", "বিরোধের সময়সীমা শেষ") : tx("You can't open a dispute on this order", "এই অর্ডারে বিরোধ খুলতে পারবেন না")); }
    toast.success(tx(`Dispute ${code} opened`, `বিরোধ ${code} খোলা হয়েছে`), tx(`The seller must reply within ${disputeReplyDays()} days.`, `বিক্রেতাকে ${disputeReplyDays()} দিনের মধ্যে উত্তর দিতে হবে।`));
    router.push(`/app/orders/${o!.id}`);
  }
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader crumbs={[{ label: tx("Orders", "অর্ডার"), href: "/app/orders" }, { label: o.code, href: `/app/orders/${o.id}` }, { label: tx("Dispute", "বিরোধ") }]} title={tx("Open a dispute", "বিরোধ খুলুন")} subtitle={tx("Try messaging the other side first.", "প্রথমে অপর পক্ষকে বার্তা দিন।")} />
      <Card className="space-y-5 p-5">
        <RadioCards name="reason" columns={1} value={reason} onChange={setReason} options={[{ value: "not_delivered", label: tx("Not delivered on time", "সময়মতো ডেলিভারি হয়নি") }, { value: "quality", label: tx("Not as described", "বর্ণনার সঙ্গে মেলে না") }, { value: "unresponsive", label: tx("Other side not responding", "অপর পক্ষ সাড়া দিচ্ছে না") }, { value: "payment", label: tx("Payment problem", "পেমেন্ট সমস্যা") }]} />
        <Field label={tx("What happened?", "কী হয়েছে?")} required error={err}><Textarea rows={5} value={detail} onChange={(e) => setDetail(e.target.value)} /></Field>
        <Field label={tx("Evidence", "প্রমাণ")} optional={tx("optional", "ঐচ্ছিক")}><FileDrop compact onDone={(f) => setFiles([...files, f.name])} />{files.map((f) => <p key={f} className="mt-1 text-[12.5px]">📎 {f}</p>)}</Field>
        <div className="flex justify-end gap-2"><Link href={`/app/orders/${o.id}`}><Button variant="ghost">{tx("Back", "ফিরুন")}</Button></Link><Button variant="danger" onClick={submit}><Scale className="h-4 w-4" />{tx("Open dispute", "বিরোধ খুলুন")}</Button></div>
      </Card>
    </div>
  );
}
