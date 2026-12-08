"use client";
import { useRouter } from "next/navigation";
import { useApp } from "@/store";
import { useI18n, Code } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { SimNotice } from "@/components/ui/demo";
import { METHOD_LABEL } from "@/components/shared/payment-bits";

/** My payments: every payment intent I made, with status from verified callbacks (FR-PAY-002…005). */
export default function MyPayments() {
  const { tx, L, bdt, dateTime } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const router = useRouter();
  if (!user) return null;
  const rows = st.payments.filter((p) => p.payerId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const what = (p: (typeof rows)[number]) => { const o = st.orders.find((x) => x.id === p.orderId); const i = st.invoices.find((x) => x.id === p.invoiceId); return o ? `${o.code} · ${L(o.title)}` : i ? `${i.code} · ${L(i.description)}` : "—"; };
  return (
    <div>
      <PageHeader title={tx("Payments", "পেমেন্ট")} subtitle={tx("Every payment attempt you made and what the provider reported.", "আপনার প্রতিটি পেমেন্ট চেষ্টা ও প্রোভাইডার যা জানিয়েছে।")} />
      <SimNotice className="mb-4">{tx("All payments are simulated. No money moves and no card or wallet details are stored.", "সব পেমেন্ট অনুকরণ। কোনো টাকা লেনদেন হয় না এবং কার্ড বা ওয়ালেটের তথ্য সংরক্ষণ হয় না।")}</SimNotice>
      <DataTable rows={rows} onRowClick={(p) => router.push(`/app/payments/${p.id}`)} search={(p) => `${p.code} ${what(p)} ${p.pspRef}`} exportName="my-payments" empty={{ title: tx("No payments yet", "এখনো কোনো পেমেন্ট নেই") }}
        filters={[{ key: "s", label: tx("Status", "অবস্থা"), options: ["succeeded", "pending", "failed", "cancelled", "refunded"].map((v) => ({ value: v, label: v })), test: (p, v) => p.status === v }]}
        columns={[
          { key: "c", header: tx("Payment", "পেমেন্ট"), cell: (p) => <span><span className="font-medium text-ink-900">{<Code v={p.code} />}</span><span className="block max-w-[280px] truncate text-[11.5px] text-ink-400">{what(p)}</span></span> },
          { key: "m", header: tx("Method", "পদ্ধতি"), cell: (p) => L(METHOD_LABEL[p.method]), hideOnMobile: true },
          { key: "a", header: tx("Amount", "পরিমাণ"), cell: (p) => <span className="tabular">{bdt(p.amount)}</span>, sort: (p) => p.amount },
          { key: "d", header: tx("When", "কখন"), cell: (p) => dateTime(p.createdAt), sort: (p) => p.createdAt, hideOnMobile: true },
          { key: "s", header: tx("Status", "অবস্থা"), cell: (p) => <StatusBadge status={p.status} /> },
        ]} />
    </div>
  );
}
