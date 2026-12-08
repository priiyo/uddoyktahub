"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Undo2 } from "lucide-react";
import { useApp } from "@/store";
import { useI18n, Code } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { METHOD_LABEL } from "@/components/shared/payment-bits";
import { requestRefund } from "@/services/billing";
import { isReadOnly } from "@/lib/rbac";
import type { Payment } from "@/data/types";

/** F-10 Transactions ledger (FR-PAY-002…006). Read-only for Auditor. */
export default function Transactions() {
  const { tx, L, bdt, dateTime } = useI18n();
  const { role } = useSession();
  const st = useApp();
  const router = useRouter();
  const ro = isReadOnly(role);
  const [rf, setRf] = useState<Payment | null>(null);
  const [amt, setAmt] = useState(0);
  const [reason, setReason] = useState("");
  const rows = [...st.payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const name = (id: string) => st.users.find((u) => u.id === id)?.name ?? id;
  const ref = (p: Payment) => st.orders.find((o) => o.id === p.orderId)?.code ?? st.invoices.find((i) => i.id === p.invoiceId)?.code ?? "—";
  return (
    <div>
      <PageHeader title={tx("Transactions", "লেনদেন")} subtitle={tx("Every payment intent with its provider status, fee and reconciliation state.", "প্রতিটি পেমেন্ট ইনটেন্ট, প্রোভাইডার অবস্থা, ফি ও রিকনসিলিয়েশনসহ।")} />
      <DataTable rows={rows} onRowClick={(p) => router.push(`/app/payments/${p.id}`)} search={(p) => `${p.code} ${p.pspRef} ${name(p.payerId)} ${ref(p)}`} exportName="transactions" pageSize={12}
        filters={[
          { key: "s", label: tx("Status", "অবস্থা"), options: ["succeeded", "pending", "failed", "cancelled", "refunded", "partially_refunded"].map((v) => ({ value: v, label: v })), test: (p, v) => p.status === v },
          { key: "m", label: tx("Method", "পদ্ধতি"), options: Object.entries(METHOD_LABEL).map(([k, v]) => ({ value: k, label: L(v) })), test: (p, v) => p.method === v },
          { key: "r", label: tx("Reconciled", "রিকনসাইলড"), options: [{ value: "y", label: tx("Yes", "হ্যাঁ") }, { value: "n", label: tx("No", "না") }], test: (p, v) => p.reconciled === (v === "y") },
        ]}
        columns={[
          { key: "c", header: tx("Payment", "পেমেন্ট"), cell: (p) => <span><span className="font-medium text-ink-900">{<Code v={p.code} />}</span><span className="block font-mono text-[11px] text-ink-400">{p.pspRef}</span></span> },
          { key: "f", header: tx("For", "যার জন্য"), cell: (p) => ref(p), hideOnMobile: true },
          { key: "p", header: tx("Payer", "প্রদানকারী"), cell: (p) => name(p.payerId), hideOnMobile: true },
          { key: "a", header: tx("Amount", "পরিমাণ"), cell: (p) => <span className="tabular">{bdt(p.amount)}</span>, sort: (p) => p.amount },
          { key: "fee", header: tx("Fee", "ফি"), cell: (p) => <span className="tabular text-ink-500">{bdt(p.fee)}</span>, hideOnMobile: true },
          { key: "d", header: tx("When", "কখন"), cell: (p) => dateTime(p.createdAt), sort: (p) => p.createdAt, hideOnMobile: true },
          { key: "s", header: tx("Status", "অবস্থা"), cell: (p) => <StatusBadge status={p.status} /> },
          { key: "x", header: "", cell: (p) => (p.status === "succeeded" && !ro && !st.refunds.some((r) => r.paymentId === p.id && r.status !== "rejected") ? <span onClick={(e) => e.stopPropagation()}><Button size="sm" variant="ghost" onClick={() => { setRf(p); setAmt(p.amount); setReason(""); }}><Undo2 className="h-4 w-4" />{tx("Refund", "রিফান্ড")}</Button></span> : null) },
        ]} />
      <Dialog open={!!rf} onOpenChange={(v) => !v && setRf(null)} size="sm" title={tx(`Request refund · ${rf?.code ?? ""}`, `রিফান্ড অনুরোধ · ${rf?.code ?? ""}`)} description={tx("A second finance user must approve before the provider refund runs (maker-checker).", "প্রোভাইডার রিফান্ডের আগে দ্বিতীয় একজন ফাইন্যান্স ব্যবহারকারীকে অনুমোদন দিতে হবে (মেকার-চেকার)।")}
        footer={<><Button variant="ghost" onClick={() => setRf(null)}>{tx("Cancel", "বাতিল")}</Button><Button disabled={!rf || amt <= 0 || amt > rf.amount || reason.trim().length < 5} onClick={() => { if (!rf) return; const r = requestRefund(rf.id, amt, reason); toast.success(tx(`${r.code} sent for approval`, `${r.code} অনুমোদনে পাঠানো হয়েছে`)); setRf(null); }}>{tx("Request refund", "রিফান্ড অনুরোধ")}</Button></>}>
        {rf && <div className="space-y-3"><Field label={tx("Amount (৳)", "পরিমাণ (৳)")} hint={tx(`Up to ${bdt(rf.amount)}. Less than full = partial refund.`, `সর্বোচ্চ ${bdt(rf.amount)}। কম হলে আংশিক রিফান্ড।`)}><Input type="number" value={amt} min={1} max={rf.amount} onChange={(e) => setAmt(Number(e.target.value))} /></Field><Field label={tx("Reason", "কারণ")} required><Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field></div>}
      </Dialog>
    </div>
  );
}
