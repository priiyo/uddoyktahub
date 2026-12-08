"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, CreditCard } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { EntHero, Ring, ghostOnDark } from "@/components/ent/kit";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/form";
import { Dialog } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/shared/status";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { PaymentSimulator } from "@/components/shared/payment-simulator";
import { PLANS, planPrice } from "@/data/plans";
import { cancelSubscription, changePlan, payInvoice } from "@/services/billing";
import { apiActive } from "@/services/api";
import { isServerId, serverError, syncSubscription, useServerSync } from "@/services/server-sync";
import { cn } from "@/lib/utils";
import type { Invoice, Subscription } from "@/data/types";

/** F-04 Subscription: current plan, change plan (pays an invoice first), cancel (FR-SUB-001…004). */
export default function SubscriptionPage() {
  const { tx, L, bdt, date, num } = useI18n();
  const { user, org } = useSession();
  const st = useApp();
  const [cycle, setCycle] = useState<Subscription["cycle"]>("monthly");
  const [pay, setPay] = useState<Invoice | null>(null);
  const [cancel, setCancel] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [server] = useState(apiActive);
  useServerSync(syncSubscription, []);
  if (!user) return null;
  const sub = st.subscriptions.find((s) => s.userId === user.id && (!server || isServerId(s.id)));
  const current = sub && sub.status !== "cancelled" ? sub.plan : "free";
  const overdue = st.invoices.find((i) => i.userId === user.id && i.kind === "subscription" && i.status === "overdue");
  const choose = async (plan: Subscription["plan"]) => {
    setBusy(plan);
    let inv;
    try { inv = await changePlan(user.id, org?.id ?? user.id, plan, cycle); } catch (e) { setBusy(null); return toast.error(serverError(e) ?? tx("Couldn't change the plan", "প্ল্যান বদলানো যায়নি")); }
    setBusy(null);
    if (inv) setPay(inv); else toast.success(tx("You will move to Free at the end of this period.", "এই মেয়াদ শেষে আপনি ফ্রি-তে যাবেন।"));
  };
  return (
    <div>
      <EntHero
        eyebrow={tx("Your plan", "আপনার প্ল্যান")}
        title={<span className="flex flex-wrap items-center gap-3">{L(PLANS.find((p) => p.id === current)!.name)}{sub && <StatusBadge status={sub.status} />}</span>}
        sub={sub ? (sub.status === "cancelled" ? tx(`Cancelled · access until ${date(sub.renewsAt)}`, `বাতিল · ${date(sub.renewsAt)} পর্যন্ত ব্যবহার`) : tx(`${sub.cycle === "yearly" ? "Yearly" : "Monthly"} · renews ${date(sub.renewsAt)}`, `${sub.cycle === "yearly" ? "বার্ষিক" : "মাসিক"} · নবায়ন ${date(sub.renewsAt)}`)) : tx("You are on the free plan.", "আপনি ফ্রি প্ল্যানে আছেন।")}
        actions={<><Link href="/app/billing/invoices"><Button variant="lime">{tx("Invoices", "ইনভয়েস")}</Button></Link>{sub && sub.status !== "cancelled" && sub.plan !== "free" && <Button variant="ghost" className={ghostOnDark} onClick={() => setCancel(true)}>{tx("Cancel plan", "প্ল্যান বাতিল")}</Button>}</>}
        art={sub && sub.status !== "cancelled" ? (() => { const total = sub.cycle === "yearly" ? 365 : 30; const left = Math.max(0, Math.ceil((new Date(sub.renewsAt).getTime() - Date.now()) / 864e5)); return (
          <div className="flex items-center justify-center gap-4 lg:justify-end">
            <Ring value={Math.min(100, (left / total) * 100)} size={120} stroke={10} color="#c8f169" track="rgba(255,255,255,0.1)"><div className="text-center"><p className="text-[28px] leading-none font-semibold tabular">{num(left)}</p><p className="mt-1 text-[11px] text-white/55">{tx("days left", "দিন বাকি")}</p></div></Ring>
          </div>); })() : undefined}
      />
      <SimNotice className="mb-4">{tx("Plan prices are samples within the Feasibility Study range (৳499–1,999/month) and pending pricing approval (TBD-06). Payments are simulated.", "প্ল্যানের দাম সম্ভাব্যতা সমীক্ষার সীমার (মাসে ৳৪৯৯–১,৯৯৯) নমুনা এবং মূল্য অনুমোদনের অপেক্ষায় (TBD-06)। পেমেন্ট অনুকরণ।")}</SimNotice>
      {overdue && <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-warning-600/30 bg-warning-50 px-4 py-3 text-[13px] text-warning-700"><span className="flex-1">{tx(`Invoice ${overdue.code} is overdue. Premium tools may pause after the grace period (working assumption: 7 days).`, `ইনভয়েস ${overdue.code} বকেয়া। গ্রেস পিরিয়ডের পর প্রিমিয়াম টুল বন্ধ হতে পারে (কার্যকর অনুমান: ৭ দিন)।`)}</span><Button size="sm" onClick={() => setPay(overdue)}><CreditCard className="h-4 w-4" />{tx("Pay now", "এখনই পরিশোধ")}</Button></div>}
      {server ? <p className="mb-4 text-center text-[12.5px] text-ink-500">{tx("Server plans are monthly only (DEMO server).", "সার্ভারের প্ল্যান শুধু মাসিক (ডেমো সার্ভার)।")}</p> : <div className="mb-4 flex justify-center"><Segmented id="cyc" value={cycle} onChange={setCycle} options={[{ value: "monthly", label: tx("Monthly", "মাসিক") }, { value: "yearly", label: tx("Yearly · 2 months free", "বার্ষিক · ২ মাস ফ্রি") }]} /></div>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((p) => {
          const isCur = p.id === current && (p.id === "free" || sub?.cycle === cycle);
          return (
            <Card key={p.id} className={cn("relative flex flex-col rounded-[20px] p-5 transition hover:-translate-y-0.5", p.popular && "border-brand-600 shadow-raised", p.id === current && "ring-2 ring-lime-300")}>
              {p.popular && <span className="absolute -top-2.5 left-5 rounded-full bg-brand-700 px-2 py-0.5 text-[11px] font-semibold text-white">{tx("Most popular", "সবচেয়ে জনপ্রিয়")}</span>}
              <p className="font-semibold text-ink-900">{L(p.name)}</p>
              <p className="mt-0.5 text-[12.5px] text-ink-500">{L(p.tagline)}</p>
              <p className="mt-3 text-[26px] font-semibold tracking-tight tabular">{bdt(planPrice(p.id, cycle))}<span className="text-[13px] font-normal text-ink-500">/{cycle === "yearly" ? tx("year", "বছর") : tx("month", "মাস")}</span></p>
              <ul className="mt-3 flex-1 space-y-1.5 text-[13px]">{p.features.map((f, i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />{L(f)}</li>)}</ul>
              <Button className="mt-4 w-full" variant={isCur ? "secondary" : p.popular ? "primary" : "secondary"} disabled={isCur} loading={busy === p.id} onClick={() => choose(p.id)}>{isCur ? tx("Current plan", "বর্তমান প্ল্যান") : p.id === "free" ? tx("Switch to Free", "ফ্রি-তে যান") : tx(`Choose ${p.name.en}`, `${p.name.bn} বাছুন`)}</Button>
            </Card>
          );
        })}
      </div>
      <Dialog open={!!pay} onOpenChange={(v) => !v && setPay(null)} title={pay ? tx(`Pay ${pay.code}`, `${pay.code} পরিশোধ`) : ""} description={pay ? `${L(pay.description)} · ${tx("incl. VAT", "ভ্যাটসহ")}` : undefined}>
        {pay && <PaymentSimulator amount={pay.amount + pay.vat} onCancel={() => setPay(null)} onResult={async (m, o) => { await payInvoice(pay.id, m, o); if (o === "succeeded") { toast.success(tx("Plan updated", "প্ল্যান হালনাগাদ হয়েছে")); setPay(null); } }} />}
      </Dialog>
      <Dialog open={cancel} onOpenChange={setCancel} size="sm" title={tx("Cancel your plan?", "প্ল্যান বাতিল করবেন?")} description={tx("You keep access until the end of the paid period. No partial refunds (working assumption).", "পরিশোধিত মেয়াদের শেষ পর্যন্ত ব্যবহার করতে পারবেন। আংশিক ফেরত নেই (কার্যকর অনুমান)।")}
        footer={<><Button variant="ghost" onClick={() => setCancel(false)}>{tx("Keep plan", "প্ল্যান রাখুন")}</Button><Button variant="danger" onClick={() => { if (sub) cancelSubscription(sub.id); setCancel(false); toast.success(tx("Plan cancelled", "প্ল্যান বাতিল হয়েছে")); }}>{tx("Cancel plan", "প্ল্যান বাতিল")}</Button></>} />
    </div>
  );
}
