"use client";
import { CheckCircle2, CircleDashed, Copy, XCircle } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useI18n, Code } from "@/i18n";
import type { Invoice, Order, Payment } from "@/data/types";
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

/** Printable invoice / receipt body: header, parties, lines, payment trail and a PAID stamp once the provider confirms. */
export function InvoiceDoc({ inv, payment }: { inv: Invoice; payment?: Payment }) {
  const { tx, L, bdt, date, dateTime, num } = useI18n();
  const st = useApp();
  const reduce = useReducedMotion();
  const org = st.orgs.find((o) => o.id === inv.orgId);
  const pay = payment ?? st.payments.find((p) => p.invoiceId === inv.id && p.status === "succeeded");
  const paid = inv.status === "paid";
  const vatPct = inv.amount ? Math.round((inv.vat / inv.amount) * 1000) / 10 : 0;
  const kind = { subscription: tx("Subscription", "সাবস্ক্রিপশন"), cohort: tx("Programme fee", "কর্মসূচি ফি"), order: tx("Marketplace order", "মার্কেটপ্লেস অর্ডার"), package: tx("Package", "প্যাকেজ") }[inv.kind];
  const trail = [
    { l: tx("Issued", "ইস্যু"), at: inv.issuedAt, on: true },
    { l: tx("Payment started", "পেমেন্ট শুরু"), at: pay?.createdAt, on: !!pay },
    { l: tx("Provider confirmed", "প্রোভাইডার নিশ্চিত"), at: pay?.callbacks.find((c) => c.verified)?.at ?? pay?.createdAt, on: !!pay },
    { l: tx("Receipt ready", "রসিদ প্রস্তুত"), at: pay ? pay.createdAt : undefined, on: paid },
  ];
  return (
    <div className="relative overflow-hidden rounded-2xl border border-black/[0.07] bg-white text-[13px] print:border-0">
      <div className="flex items-start justify-between gap-4 bg-night-900 px-5 py-4 text-white">
        <div><p className="text-[11.5px] tracking-wide text-white/55 uppercase">{paid ? tx("Receipt", "রসিদ") : tx("Invoice", "ইনভয়েস")}</p><p className="mt-0.5 font-mono text-[15px] font-semibold">{<Code v={inv.code} />}</p><p className="mt-1 text-[12px] text-white/60">{kind}</p></div>
        <div className="text-right"><p className="font-semibold text-lime-300">UddoyktaHub</p><p className="text-[11.5px] text-white/55">eHut Limited · {tx("sample address", "নমুনা ঠিকানা")}</p><span className="mt-1 inline-block rounded bg-gold-100 px-1.5 text-[10px] font-bold text-gold-800">DEMO</span></div>
      </div>
      <div className="relative p-5">
        {paid && (
          <motion.span initial={reduce ? false : { scale: 1.6, opacity: 0, rotate: -24 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.15 }} className="pointer-events-none absolute top-4 right-6 rounded-lg border-[3px] border-success-600/70 px-3 py-1 text-[18px] font-bold tracking-[0.15em] text-success-600/80">{tx("PAID", "পরিশোধিত")}</motion.span>
        )}
        <div className="grid grid-cols-2 gap-3 text-[12.5px]">
          <div><p className="text-ink-500">{tx("Billed to", "প্রাপক")}</p><p className="font-medium text-ink-900">{org ? L(org.name) : "—"}</p>{org?.district && <p className="text-[11.5px] text-ink-500">{org.district}</p>}</div>
          <div className="text-right"><p className="text-ink-500">{tx("Issued / due", "ইস্যু / নির্ধারিত")}</p><p className="font-medium text-ink-900">{date(inv.issuedAt)} / {date(inv.dueAt)}</p></div>
        </div>
        <table className="mt-4 w-full"><tbody>
          <tr className="border-y border-line"><td className="py-2.5"><span className="font-medium text-ink-900">{L(inv.description)}</span><span className="block text-[11.5px] text-ink-500">{tx("Qty 1", "পরিমাণ ১")}</span></td><td className="py-2.5 text-right tabular">{bdt(inv.amount)}</td></tr>
          <tr><td className="py-1.5 text-ink-500">{tx(`VAT (${vatPct}%, sample)`, `ভ্যাট (${num(vatPct)}%, নমুনা)`)}</td><td className="py-1.5 text-right tabular">{bdt(inv.vat)}</td></tr>
          <tr className="border-t border-line text-[15px] font-semibold"><td className="py-2.5">{tx("Total", "মোট")}</td><td className="py-2.5 text-right tabular">{bdt(inv.amount + inv.vat)}</td></tr>
        </tbody></table>
        <div className="mt-4 rounded-xl bg-[#f3f7f4] p-4">
          <p className="mb-3 text-[12px] font-semibold text-ink-700">{tx("Payment trail", "পেমেন্টের ধাপ")}</p>
          <ol className="relative grid grid-cols-4">
            <span className="absolute top-[9px] right-[12%] left-[12%] h-[2px] bg-ink-200" />
            <motion.span initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: (trail.filter((t) => t.on).length - 1) / 3 }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }} style={{ transformOrigin: "left" }} className="absolute top-[9px] left-[12%] h-[2px] w-[76%] bg-brand-600" />
            {trail.map((t, i) => (
              <li key={i} className="relative flex flex-col items-center text-center">
                <span className={`h-5 w-5 rounded-full border-[3px] ${t.on ? "border-brand-600 bg-white" : "border-ink-200 bg-[#f3f7f4]"}`} />
                <span className={`mt-1.5 text-[11px] leading-tight ${t.on ? "text-ink-800" : "text-ink-400"}`}>{t.l}</span>
                {t.on && t.at && <span className="text-[10.5px] text-ink-400">{date(t.at, "short")}</span>}
              </li>
            ))}
          </ol>
          {pay && <p className="mt-3 text-[12px] text-ink-600">{L(METHOD_LABEL[pay.method])} · {<Code v={pay.code} />} · {tx("ref", "রেফ")} <span className="font-mono">{pay.pspRef}</span> · {dateTime(pay.createdAt)}</p>}
        </div>
        <p className="mt-3 text-[11px] text-ink-400">{tx("Sample document for the prototype. VAT treatment and legal invoice format are pending finance approval.", "প্রোটোটাইপের নমুনা নথি। ভ্যাট ও আইনি ইনভয়েস ফরম্যাট আর্থিক অনুমোদনের অপেক্ষায়।")}</p>
      </div>
    </div>
  );
}

/** Receipt for a marketplace order paid through the PSP (orders carry no separate invoice record in the DEMO data). */
export function orderReceipt(st: { payments: Payment[]; orders: Order[] }, orderId: string): { inv: Invoice; pay: Payment } | null {
  const o = st.orders.find((x) => x.id === orderId);
  const pay = st.payments.find((p) => p.orderId === orderId && p.status === "succeeded");
  if (!o || !pay) return null;
  return { pay, inv: { id: `rc_${pay.id}`, code: `RCT-${o.code.replace(/^ORD-/, "")}`, orgId: o.buyerOrgId, userId: o.buyerId, kind: "order", description: o.title, amount: o.amount, vat: 0, status: "paid", issuedAt: pay.createdAt, dueAt: pay.createdAt } };
}
