"use client";
import { CheckCircle2, CircleDashed, Copy, XCircle } from "lucide-react";
import { useI18n } from "@/i18n";
import type { Invoice, Payment } from "@/data/types";
import { useApp } from "@/store";

export const METHOD_LABEL: Record<Payment["method"], { en: string; bn: string }> = {
  bkash: { en: "bKash", bn: "বিকাশ" }, nagad: { en: "Nagad", bn: "নগদ" }, rocket: { en: "Rocket", bn: "রকেট" }, card: { en: "Card", bn: "কার্ড" }, bank: { en: "Bank transfer", bn: "ব্যাংক ট্রান্সফার" },
};

/** Provider callback log for a payment intent (FR-PAY-004 idempotency is visible through the duplicate flag). */
export function CallbackLog({ p }: { p: Payment }) {
  const { tx, dateTime } = useI18n();
  if (p.callbacks.length === 0) return <p className="text-[13px] text-ink-500">{tx("No provider callback yet. The payment stays pending until a verified callback arrives.", "এখনো প্রোভাইডার কলব্যাক আসেনি। যাচাইকৃত কলব্যাক না আসা পর্যন্ত পেমেন্ট অপেক্ষমাণ থাকে।")}</p>;
  return (
    <ol className="space-y-2">
      {p.callbacks.map((c, i) => (
        <li key={i} className="flex items-start gap-2.5 text-[13px]">
          {c.duplicate ? <Copy className="mt-0.5 h-4 w-4 text-warning-600" /> : c.event.includes("failed") ? <XCircle className="mt-0.5 h-4 w-4 text-danger-600" /> : c.verified ? <CheckCircle2 className="mt-0.5 h-4 w-4 text-success-600" /> : <CircleDashed className="mt-0.5 h-4 w-4 text-ink-400" />}
          <div className="min-w-0">
            <p className="font-mono text-[12.5px] text-ink-900">{c.event}</p>
            <p className="text-[12px] text-ink-500">{dateTime(c.at)} · {c.verified ? tx("signature verified (DEMO)", "স্বাক্ষর যাচাইকৃত (ডেমো)") : tx("unverified", "অযাচাইকৃত")}{c.duplicate ? tx(" · duplicate ignored (idempotent)", " · ডুপ্লিকেট উপেক্ষিত (আইডেমপোটেন্ট)") : ""}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Printable invoice / receipt body. */
export function InvoiceDoc({ inv }: { inv: Invoice }) {
  const { tx, L, bdt, date } = useI18n();
  const st = useApp();
  const org = st.orgs.find((o) => o.id === inv.orgId);
  const pay = st.payments.find((p) => p.invoiceId === inv.id && p.status === "succeeded");
  return (
    <div className="rounded-lg border border-line bg-white p-5 text-[13px] print:border-0">
      <div className="flex items-start justify-between gap-4">
        <div><p className="text-[16px] font-semibold text-ink-900">{inv.status === "paid" ? tx("Receipt", "রসিদ") : tx("Invoice", "ইনভয়েস")}</p><p className="text-ink-500">{inv.code}</p></div>
        <div className="text-right"><p className="font-semibold text-brand-800">UddoyktaHub</p><p className="text-[11.5px] text-ink-500">eHut Limited · {tx("sample address", "নমুনা ঠিকানা")}</p><span className="mt-1 inline-block rounded bg-gold-100 px-1.5 text-[10px] font-bold text-gold-800">DEMO</span></div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-[12.5px]">
        <div><p className="text-ink-500">{tx("Billed to", "প্রাপক")}</p><p className="font-medium text-ink-900">{org ? L(org.name) : "—"}</p></div>
        <div className="text-right"><p className="text-ink-500">{tx("Issued / due", "ইস্যু / নির্ধারিত")}</p><p className="font-medium text-ink-900">{date(inv.issuedAt)} / {date(inv.dueAt)}</p></div>
      </div>
      <table className="mt-4 w-full"><tbody>
        <tr className="border-y border-line"><td className="py-2">{L(inv.description)}</td><td className="py-2 text-right tabular">{bdt(inv.amount)}</td></tr>
        <tr><td className="py-1.5 text-ink-500">{tx("VAT", "ভ্যাট")}</td><td className="py-1.5 text-right tabular">{bdt(inv.vat)}</td></tr>
        <tr className="border-t border-line font-semibold"><td className="py-2">{tx("Total", "মোট")}</td><td className="py-2 text-right tabular">{bdt(inv.amount + inv.vat)}</td></tr>
      </tbody></table>
      {pay && <p className="mt-2 text-[12px] text-success-700">{tx(`Paid ${date(pay.createdAt)} · ${pay.code} · ref ${pay.pspRef}`, `পরিশোধ ${date(pay.createdAt)} · ${pay.code} · রেফ ${pay.pspRef}`)}</p>}
      <p className="mt-3 text-[11px] text-ink-400">{tx("Sample document for the prototype. VAT treatment and legal invoice format are pending finance approval.", "প্রোটোটাইপের নমুনা নথি। ভ্যাট ও আইনি ইনভয়েস ফরম্যাট আর্থিক অনুমোদনের অপেক্ষায়।")}</p>
    </div>
  );
}
