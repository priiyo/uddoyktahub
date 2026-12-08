"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, CreditCard, Landmark, Loader2, ShieldCheck, Smartphone, XCircle } from "lucide-react";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { SimNotice } from "@/components/ui/demo";
import { cn } from "@/lib/utils";
import type { Payment } from "@/data/types";

export type PayMethod = Payment["method"];
export type PayOutcome = "succeeded" | "failed" | "cancelled";

const METHODS: { id: PayMethod; en: string; bn: string; color: string; icon: typeof Smartphone }[] = [
  { id: "bkash", en: "bKash", bn: "বিকাশ", color: "#2e3449", icon: Smartphone },
  { id: "nagad", en: "Nagad", bn: "নগদ", color: "#434a60", icon: Smartphone },
  { id: "rocket", en: "Rocket", bn: "রকেট", color: "#5a6178", icon: Smartphone },
  { id: "card", en: "Visa / Mastercard", bn: "ভিসা / মাস্টারকার্ড", color: "#14213d", icon: CreditCard },
  { id: "bank", en: "Bank transfer", bn: "ব্যাংক ট্রান্সফার", color: "#0f5c4d", icon: Landmark },
];

/**
 * SIM-11 payment simulation. Mirrors the SRS rule: an order is only "paid" after a VERIFIED provider callback (FR-PAY-002…004).
 * Method names are shown as generic choices; no provider is contacted and no brand UI is reproduced.
 */
export function PaymentSimulator({ amount, onResult, onCancel }: { amount: number; onResult: (method: PayMethod, outcome: PayOutcome) => Promise<void> | void; onCancel?: () => void }) {
  const { tx, bdt } = useI18n();
  const [method, setMethod] = useState<PayMethod>("bkash");
  const [phase, setPhase] = useState<"choose" | "provider" | "verifying" | "done">("choose");
  const [outcome, setOutcome] = useState<PayOutcome | null>(null);

  async function finish(o: PayOutcome) {
    setOutcome(o);
    setPhase("verifying");
    await new Promise((r) => setTimeout(r, 1500));
    await onResult(method, o);
    setPhase("done");
  }
  const m = METHODS.find((x) => x.id === method)!;

  return (
    <div>
      <AnimatePresence mode="wait">
        {phase === "choose" && (
          <motion.div key="c" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
            <p className="mb-2 text-[13px] font-medium text-ink-700">{tx("Payment method", "পেমেন্ট পদ্ধতি")}</p>
            <div role="radiogroup" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {METHODS.map((x) => (
                <button key={x.id} role="radio" aria-checked={method === x.id} onClick={() => setMethod(x.id)} className={cn("flex items-center gap-3 rounded-lg border p-3 text-left transition-all", method === x.id ? "border-brand-500 bg-brand-50/50 shadow-[0_0_0_3px_rgba(29,122,101,0.12)]" : "border-line hover:border-line-strong")}>
                  <span className="flex h-8 w-8 items-center justify-center rounded-md text-white" style={{ background: x.color }}>
                    <x.icon className="h-4 w-4" />
                  </span>
                  <span className="text-[13.5px] font-medium">{tx(x.en, x.bn)}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-lg bg-ink-50 px-4 py-3">
              <span className="text-[13px] text-ink-600">{tx("Amount", "পরিমাণ")}</span>
              <span className="text-[18px] font-semibold tabular">{bdt(amount)}</span>
            </div>
            <div className="mt-4 flex gap-2">
              {onCancel && <Button variant="secondary" onClick={onCancel}>{tx("Back", "পিছনে")}</Button>}
              <Button className="flex-1" onClick={() => setPhase("provider")}>
                {tx("Continue to ", "যান: ")}
                {tx(m.en, m.bn)}
              </Button>
            </div>
          </motion.div>
        )}
        {phase === "provider" && (
          <motion.div key="p" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <div className="demo-stripes overflow-hidden rounded-xl border-2 border-dashed border-gold-300 bg-gold-50/50">
              <div className="flex items-center justify-between bg-ink-900 px-4 py-2.5 text-white">
                <span className="text-[12.5px] font-semibold">{tx("Payment provider sandbox", "পেমেন্ট প্রোভাইডার স্যান্ডবক্স")} · {tx(m.en, m.bn)}</span>
                <span className="rounded bg-gold-400 px-1.5 text-[10px] font-bold text-ink-900">DEMO</span>
              </div>
              <div className="space-y-3 p-4">
                <p className="text-[13px] text-ink-700">{tx("In production you would complete payment on the provider's own page. Here, choose what the provider reports back:", "প্রোডাকশনে প্রোভাইডারের নিজস্ব পাতায় পেমেন্ট সম্পন্ন হবে। এখানে প্রোভাইডার কী জানাবে তা বাছুন:")}</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <Button variant="primary" onClick={() => finish("succeeded")}>{tx("Approve payment", "পেমেন্ট অনুমোদন")}</Button>
                  <Button variant="secondary" onClick={() => finish("failed")}>{tx("Simulate failure", "ব্যর্থতা অনুকরণ")}</Button>
                  <Button variant="ghost" onClick={() => finish("cancelled")}>{tx("Cancel at provider", "প্রোভাইডারে বাতিল")}</Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
        {phase === "verifying" && (
          <motion.div key="v" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center py-8 text-center">
            <div className="relative">
              <Loader2 className="h-10 w-10 animate-spin text-brand-500" />
              <ShieldCheck className="absolute inset-0 m-auto h-4.5 w-4.5 text-brand-700" />
            </div>
            <p className="mt-4 text-[14px] font-semibold">{tx("Waiting for verified callback…", "যাচাইকৃত কলব্যাকের অপেক্ষা…")}</p>
            <p className="mt-1 max-w-xs text-[12.5px] text-ink-500">{tx("Signature and amount are checked before the order changes state. Duplicate callbacks are ignored.", "অর্ডারের অবস্থা পরিবর্তনের আগে স্বাক্ষর ও পরিমাণ যাচাই হয়। ডুপ্লিকেট কলব্যাক উপেক্ষা করা হয়।")}</p>
          </motion.div>
        )}
        {phase === "done" && outcome && (
          <motion.div key="d" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center py-6 text-center">
            <motion.span initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className={cn("flex h-14 w-14 items-center justify-center rounded-full", outcome === "succeeded" ? "bg-success-50 text-success-600" : "bg-danger-50 text-danger-600")}>
              {outcome === "succeeded" ? <CheckCircle2 className="h-7 w-7" /> : <XCircle className="h-7 w-7" />}
            </motion.span>
            <p className="mt-3 text-[16px] font-semibold">{outcome === "succeeded" ? tx("Payment verified", "পেমেন্ট যাচাই সম্পন্ন") : outcome === "failed" ? tx("Payment failed. No money was taken.", "পেমেন্ট ব্যর্থ। কোনো টাকা কাটা হয়নি।") : tx("Payment cancelled", "পেমেন্ট বাতিল")}</p>
            {outcome !== "succeeded" && (
              <Button className="mt-4" variant="secondary" onClick={() => { setPhase("choose"); setOutcome(null); }}>
                {tx("Try again", "আবার চেষ্টা করুন")}
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <SimNotice className="mt-4">{tx("Simulated payment. No real provider, card or account is used, and no money moves. There is no wallet or stored balance.", "অনুকরণকৃত পেমেন্ট। কোনো আসল প্রোভাইডার, কার্ড বা অ্যাকাউন্ট ব্যবহৃত হয় না, কোনো টাকা লেনদেন হয় না। কোনো ওয়ালেট বা জমা ব্যালান্স নেই।")}</SimNotice>
    </div>
  );
}
