"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { useApp } from "@/store";
import { useI18n, Code } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader, KeyValue } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { SimNotice } from "@/components/ui/demo";
import { CallbackLog, InvoiceDoc, METHOD_LABEL } from "@/components/shared/payment-bits";

/** F-01 Payment intent detail: status, provider reference, verified callbacks, receipt (FR-PAY-002…005). */
export default function PaymentDetail() {
  const { intentId } = useParams<{ intentId: string }>();
  const { tx, L, bdt, dateTime } = useI18n();
  const { user, role } = useSession();
  const st = useApp();
  const p = st.payments.find((x) => x.id === intentId);
  const staff = role === "FIN" || role === "ADM" || role === "AUD";
  if (!p || (!staff && p.payerId !== user?.id)) return <EmptyState title={tx("Payment not found", "পেমেন্ট পাওয়া যায়নি")} action={<Link href="/app/payments"><Button size="sm">{tx("My payments", "আমার পেমেন্ট")}</Button></Link>} />;
  const o = st.orders.find((x) => x.id === p.orderId);
  const inv = st.invoices.find((x) => x.id === p.invoiceId);
  const refunds = st.refunds.filter((r) => r.paymentId === p.id);
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader crumbs={[{ label: tx("Payments", "পেমেন্ট"), href: staff ? "/app/finance/transactions" : "/app/payments" }, { label: p.code }]} title={p.code} meta={<StatusBadge status={p.status} />}
        actions={o && o.status === "pending_payment" && p.status !== "succeeded" && o.buyerId === user?.id ? <Link href={`/app/checkout/${o.id}`}><Button><RotateCcw className="h-4 w-4" />{tx("Try again", "আবার চেষ্টা")}</Button></Link> : undefined} />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card className="p-5">
            <KeyValue items={[
              { k: tx("Amount", "পরিমাণ"), v: <span className="tabular font-semibold">{bdt(p.amount)}</span> },
              { k: tx("Method", "পদ্ধতি"), v: L(METHOD_LABEL[p.method]) },
              { k: tx("Created", "তৈরি"), v: dateTime(p.createdAt) },
              { k: tx("Provider reference", "প্রোভাইডার রেফারেন্স"), v: <span className="font-mono text-[12.5px]">{p.pspRef}</span> },
              { k: tx("For", "যার জন্য"), v: o ? <Link className="text-brand-700 hover:underline" href={`/app/orders/${o.id}`}>{<Code v={o.code} />}</Link> : inv ? inv.code : "—" },
              ...(staff ? [{ k: tx("Platform fee", "প্ল্যাটফর্ম ফি"), v: bdt(p.fee) }, { k: tx("Reconciled", "রিকনসাইলড"), v: p.reconciled ? tx("Yes", "হ্যাঁ") : tx("Not yet", "এখনো না") }] : []),
            ]} />
          </Card>
          <Card className="p-5">
            <p className="mb-3 font-semibold text-ink-900">{tx("Provider callbacks", "প্রোভাইডার কলব্যাক")}</p>
            <CallbackLog p={p} />
          </Card>
          {refunds.length > 0 && <Card className="p-5"><p className="mb-2 font-semibold text-ink-900">{tx("Refunds", "রিফান্ড")}</p><ul className="space-y-1.5 text-[13px]">{refunds.map((r) => <li key={r.id} className="flex items-center gap-2"><span className="flex-1">{<Code v={r.code} />} · {r.reason}</span><span className="tabular">{bdt(r.amount)}</span><StatusBadge status={r.status} /></li>)}</ul></Card>}
        </div>
        <div className="space-y-3">
          {inv ? <InvoiceDoc inv={inv} /> : p.status === "succeeded" && o ? (
            <Card className="p-5 text-[13px]"><p className="font-semibold text-ink-900">{tx("Order receipt", "অর্ডারের রসিদ")}</p><p className="mt-1 text-ink-600">{L(o.title)}</p><div className="mt-3 flex justify-between border-t border-line pt-3 font-semibold"><span>{tx("Paid", "পরিশোধিত")}</span><span className="tabular">{bdt(p.amount)}</span></div><p className="mt-2 text-[11.5px] text-ink-400">{<Code v={o.code} />} · {<Code v={p.code} />} · {p.pspRef} · DEMO</p></Card>
          ) : <Card className="p-5 text-[13px] text-ink-500">{tx("A receipt is issued only after a verified successful payment.", "যাচাইকৃত সফল পেমেন্টের পরই রসিদ দেওয়া হয়।")}</Card>}
          {inv && <Button variant="secondary" className="w-full" onClick={() => window.print()}>{tx("Print / save as PDF", "প্রিন্ট / পিডিএফ সংরক্ষণ")}</Button>}
          <SimNotice>{tx("Order status changes only on a verified callback. Duplicate callbacks are ignored.", "শুধু যাচাইকৃত কলব্যাকে অর্ডারের অবস্থা বদলায়। ডুপ্লিকেট কলব্যাক উপেক্ষিত হয়।")}</SimNotice>
        </div>
      </div>
    </div>
  );
}
