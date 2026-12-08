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
  if (!o) return <EmptyState title={tx("Order not found", "অর্ডার পাওয়া যায়নি")} />;
  const d = st.disputes.find((x) => x.orderId === o.id);
  const party = user?.id === o.buyerId || user?.id === o.sellerId;
  if (d) return (
    <div className="mx-auto max-w-2xl">
      <PageHeader crumbs={[{ label: tx("Orders", "অর্ডার"), href: "/app/orders" }, { label: o.code, href: `/app/orders/${o.id}` }, { label: d.code }]} title={tx("Dispute", "বিরোধ")} meta={<StatusBadge status={d.status} />} />
      <Card className="p-5"><p className="font-semibold">{d.reason}</p><p className="mt-1 text-[13.5px] text-ink-600">{d.detail}</p>
        <div className="mt-5"><Timeline items={[{ title: tx("Dispute opened", "বিরোধ খোলা হয়েছে"), meta: dateTime(d.createdAt), state: "done" }, ...d.notes.map((n) => ({ title: st.users.find((u) => u.id === n.by)?.name ?? n.by, meta: dateTime(n.at), body: n.text, state: "done" as const })), { title: d.status.startsWith("resolved") || d.status === "closed" ? tx("Resolved", "সমাধান হয়েছে") : tx("Under review by marketplace operations", "মার্কেটপ্লেস অপারেশনসের পর্যালোচনায়"), state: d.status.startsWith("resolved") || d.status === "closed" ? "done" : "current" }]} /></div>
      </Card>
    </div>
  );
  if (!party) return <EmptyState kind="lock" title={tx("Only the buyer or seller can open a dispute", "শুধু ক্রেতা বা বিক্রেতা বিরোধ খুলতে পারেন")} />;
  function submit() {
    if (detail.trim().length < 20) return setErr(tx("Describe what happened in at least 20 characters.", "অন্তত ২০ অক্ষরে কী হয়েছে লিখুন।"));
    const label: Record<string, string> = { not_delivered: "Not delivered on time", quality: "Not as described", unresponsive: "Other side not responding", payment: "Payment problem" };
    const code = raiseDispute(o!.id, label[reason] ?? reason, detail.trim() + (files.length ? `\nEvidence: ${files.join(", ")}` : ""));
    toast.success(tx(`Dispute ${code} opened`, `বিরোধ ${code} খোলা হয়েছে`), tx("We'll reply within the support SLA (placeholder values).", "সাপোর্ট SLA-এর মধ্যে উত্তর দেব (প্লেসহোল্ডার মান)।"));
    router.push(`/app/orders/${o!.id}`);
  }
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader crumbs={[{ label: tx("Orders", "অর্ডার"), href: "/app/orders" }, { label: o.code, href: `/app/orders/${o.id}` }, { label: tx("Dispute", "বিরোধ") }]} title={tx("Open a dispute", "বিরোধ খুলুন")} subtitle={tx("Try messaging the other side first. A dispute pauses the order until operations decide.", "প্রথমে অপর পক্ষকে বার্তা দিন। বিরোধ অপারেশনসের সিদ্ধান্ত পর্যন্ত অর্ডার থামিয়ে রাখে।")} />
      <Card className="space-y-5 p-5">
        <RadioCards name="reason" columns={1} value={reason} onChange={setReason} options={[{ value: "not_delivered", label: tx("Not delivered on time", "সময়মতো ডেলিভারি হয়নি") }, { value: "quality", label: tx("Not as described", "বর্ণনার সঙ্গে মেলে না") }, { value: "unresponsive", label: tx("Other side not responding", "অপর পক্ষ সাড়া দিচ্ছে না") }, { value: "payment", label: tx("Payment problem", "পেমেন্ট সমস্যা") }]} />
        <Field label={tx("What happened?", "কী হয়েছে?")} required error={err}><Textarea rows={5} value={detail} onChange={(e) => setDetail(e.target.value)} /></Field>
        <Field label={tx("Evidence", "প্রমাণ")} optional={tx("optional", "ঐচ্ছিক")}><FileDrop compact onDone={(f) => setFiles([...files, f.name])} />{files.map((f) => <p key={f} className="mt-1 text-[12.5px]">📎 {f}</p>)}</Field>
        <div className="flex justify-end gap-2"><Link href={`/app/orders/${o.id}`}><Button variant="ghost">{tx("Back", "ফিরুন")}</Button></Link><Button variant="danger" onClick={submit}><Scale className="h-4 w-4" />{tx("Open dispute", "বিরোধ খুলুন")}</Button></div>
      </Card>
    </div>
  );
}
