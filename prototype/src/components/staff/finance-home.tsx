"use client";
import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, CreditCard, Percent, Receipt, RefreshCcw, Zap } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PlaceholderPanel } from "@/components/shared/dashboard";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { SimNotice, StatusTag } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { isPaidOrder, lastMonths } from "@/services/metrics";
import { simulatePspEvent } from "@/services/billing";
import { isReadOnly } from "@/lib/rbac";
import { METHOD_LABEL } from "@/components/shared/payment-bits";
import { EntHero, Panel, FnFooter, HeroStats, ghostOnDark } from "@/components/ent/kit";
import { HeroBars, Stack, linkCls } from "./bits";

const COLORS = ["#1d7a65", "#2563a8", "#c98a1b", "#7a3670", "#8a8fa3"];

/** D13 Payment & Finance: payments (B), commissions (A), settlements (A), refunds (B), payouts (E, AP-02) + blueprint addition: simulated PSP status changes. */
export function FinanceHome() {
  const { tx, L, num, bdt, date, dateTime } = useI18n();
  const { role } = useSession();
  const st = useApp();
  const ro = isReadOnly(role);
  const [pick, setPick] = useState("");
  const months = lastMonths(6);
  const ok = st.payments.filter((p) => p.status === "succeeded" || p.status === "refunded" || p.status === "partially_refunded");
  const orderPaid = st.orders.filter((o) => isPaidOrder(o.status));
  const gmv = orderPaid.reduce((a, o) => a + o.amount, 0);
  const commission = orderPaid.reduce((a, o) => a + Math.round((o.amount * o.feePct) / 100), 0);
  const subsRev = st.invoices.filter((i) => i.status === "paid" && i.kind !== "order").reduce((a, i) => a + i.amount, 0);
  const unrec = st.payments.filter((p) => p.status === "succeeded" && !p.reconciled);
  const refundsOpen = st.refunds.filter((r) => r.status === "requested" || r.status === "approved");
  const pending = st.payments.filter((p) => p.status === "pending" || p.status === "created");
  const failed = st.payments.filter((p) => p.status === "failed").length;
  const openStatements = st.settlements.filter((s) => s.status !== "settled").length;
  const byMethod = Object.entries(ok.reduce<Record<string, number>>((a, p) => ({ ...a, [p.method]: (a[p.method] ?? 0) + p.amount }), {})).sort((a, b) => b[1] - a[1]);
  const monthly = months.map((m) => ok.filter((p) => p.createdAt.slice(0, 7) === m).reduce((a, p) => a + p.amount, 0));
  const k = (n: number) => (n >= 1000 ? `${num(Math.round(n / 1000))}k` : num(n));
  const tasks = [
    { href: "/app/finance/refunds", icon: AlertTriangle, tone: "text-warning-600 bg-warning-50", n: refundsOpen.length, l: tx("refunds waiting (maker-checker)", "রিফান্ড অপেক্ষমাণ (মেকার-চেকার)") },
    { href: "/app/finance/reconciliation", icon: RefreshCcw, tone: "text-info-600 bg-info-50", n: unrec.length, l: tx("payments to reconcile", "পেমেন্ট রিকনসাইল বাকি") },
    { href: "/app/finance/transactions", icon: CreditCard, tone: "text-danger-600 bg-danger-50", n: failed + pending.length, l: tx(`failed (${failed}) or pending (${pending.length}) payments`, `ব্যর্থ (${num(failed)}) বা অপেক্ষমাণ (${num(pending.length)}) পেমেন্ট`) },
    { href: "/app/finance/adjustments", icon: Receipt, tone: "text-ink-600 bg-ink-100", n: openStatements, l: tx("open settlement statements", "খোলা সেটেলমেন্ট বিবরণী") },
  ];
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold">D13</span>{tx("Payments & finance", "পেমেন্ট ও ফাইন্যান্স")}</span>}
        title={tx(`${bdt(commission + subsRev)} platform revenue`, `${bdt(commission + subsRev)} প্ল্যাটফর্ম আয়`)}
        sub={tx("Only payments the provider confirmed. GMV is the value of paid orders, not revenue.", "শুধু প্রোভাইডার-নিশ্চিত পেমেন্ট। জিএমভি হলো পরিশোধিত অর্ডারের মূল্য, আয় নয়।")}
        actions={<><Link href="/app/finance/reconciliation"><Button variant="lime"><RefreshCcw className="h-4 w-4" />{tx("Reconcile", "রিকনসাইল")}</Button></Link><Link href="/app/finance/reports"><Button variant="ghost" className={ghostOnDark}><Receipt className="h-4 w-4" />{tx("Reports", "রিপোর্ট")}</Button></Link></>}
        art={
          <div className="space-y-3">
            <HeroBars title={tx("Verified payments by month", "মাসভিত্তিক যাচাইকৃত পেমেন্ট")} labels={months.map((m) => date(`${m}-01`, "month"))} values={monthly} format={k} />
            <div className="ml-auto max-w-[400px]"><HeroStats items={[{ l: tx("GMV, not revenue", "জিএমভি, আয় নয়"), v: `৳${k(gmv)}` }, { l: tx("Commission", "কমিশন"), v: `৳${k(commission)}`, accent: true }, { l: tx("Subs & programmes", "সাবস্ক্রিপশন ও কর্মসূচি"), v: `৳${k(subsRev)}` }]} /></div>
          </div>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel icon="alert" tone="#c27a12" title={tx("Needs attention", "মনোযোগ প্রয়োজন")}>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {tasks.map((t) => (
              <li key={t.href}><Link href={t.href} className="group flex items-center gap-3 rounded-2xl border border-black/[0.06] p-3.5 hover:border-black/15">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${t.tone}`}><t.icon className="h-[18px] w-[18px]" /></span>
                <span className="min-w-0 flex-1"><b className="block text-[20px] leading-none font-semibold tabular text-ink-900">{num(t.n)}</b><span className="mt-1 block text-[12px] leading-snug text-ink-500">{t.l}</span></span>
                <ArrowRight className="h-4 w-4 text-ink-300 group-hover:text-ink-600" />
              </Link></li>
            ))}
          </ul>
          {st.config.pendingFeeChange && <Link href="/app/admin/approvals" className="mt-3 flex items-center gap-2 rounded-xl bg-gold-50 px-3.5 py-2.5 text-[12.5px] text-gold-700"><Percent className="h-4 w-4" />{tx(`Fee change to ${st.config.pendingFeeChange.value}% awaiting second approver`, `${num(st.config.pendingFeeChange.value)}% ফি পরিবর্তন দ্বিতীয় অনুমোদনের অপেক্ষায়`)}</Link>}
        </Panel>
        <Panel icon="card" tone="#0f5c4d" title={tx("Paid by method", "পদ্ধতি অনুযায়ী পরিশোধ")} sub={tx(`${ok.length} verified payments`, `${num(ok.length)}টি যাচাইকৃত পেমেন্ট`)} delay={0.05}>
          <Stack items={byMethod.map(([m, v], i) => ({ label: L(METHOD_LABEL[m as keyof typeof METHOD_LABEL]), value: v, color: COLORS[i % COLORS.length] }))} format={bdt} />
        </Panel>
      </div>

      <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel icon="card" tone="#0f5c4d" title={tx("Latest payments", "সাম্প্রতিক পেমেন্ট")} action={<Link href="/app/finance/transactions" className={linkCls}>{tx("All transactions", "সব লেনদেন")}</Link>}>
          <ul className="-mx-2 space-y-1">{[...st.payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map((p) => (
            <li key={p.id}><Link href={`/app/payments/${p.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-[13px] hover:bg-ink-50">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-50 text-[10px] font-bold text-ink-600">{L(METHOD_LABEL[p.method]).slice(0, 2).toUpperCase()}</span>
              <span className="min-w-0 flex-1"><b className="block font-medium text-ink-900">{p.code}</b><span className="block truncate text-[11.5px] text-ink-400">{L(METHOD_LABEL[p.method])} · {dateTime(p.createdAt)}</span></span>
              <span className="font-semibold tabular text-ink-900">{bdt(p.amount)}</span><StatusBadge status={p.status} />
            </Link></li>))}</ul>
        </Panel>
        <section className="min-w-0 rounded-[20px] bg-night-900 p-5 text-white">
          <div className="flex flex-wrap items-center gap-2"><Zap className="h-4 w-4 text-lime-300" /><p className="font-semibold">{tx("PSP simulator", "পিএসপি সিমুলেটর")}</p><StatusTag status="B" /><span className="rounded bg-white/10 px-1.5 py-0.5 text-[10.5px] font-semibold text-white/70">{tx("Blueprint addition", "ব্লুপ্রিন্ট সংযোজন")}</span></div>
          <p className="mt-1.5 text-[12.5px] text-white/60">{tx("Send a verified provider callback for a pending payment, to show how statuses change. Not an SRS requirement; a prototype demo device.", "অপেক্ষমাণ পেমেন্টে যাচাইকৃত প্রোভাইডার কলব্যাক পাঠান, অবস্থা কীভাবে বদলায় দেখতে। SRS চাহিদা নয়; প্রোটোটাইপ ডেমো উপকরণ।")}</p>
          {pending.length === 0 ? <p className="mt-3 flex items-center gap-2 text-[13px] text-mint-400"><CheckCircle2 className="h-4 w-4" />{tx("No pending payments.", "কোনো অপেক্ষমাণ পেমেন্ট নেই।")}</p> : (
            <div className="mt-3 space-y-2">
              <select aria-label={tx("Pending payment", "অপেক্ষমাণ পেমেন্ট")} className="h-9 w-full rounded-lg border border-white/15 bg-white/[0.06] px-2 text-[13px] text-white [&>option]:text-ink-900" value={pick || pending[0].id} onChange={(e) => setPick(e.target.value)}>{pending.map((p) => <option key={p.id} value={p.id}>{p.code} · {bdt(p.amount)} · {dateTime(p.createdAt)}</option>)}</select>
              <div className="flex gap-2">
                <Button size="sm" variant="lime" disabled={ro} onClick={() => { simulatePspEvent(pick || pending[0].id, "succeeded"); setPick(""); toast.success(tx("Callback payment.succeeded applied", "payment.succeeded কলব্যাক প্রয়োগ হয়েছে")); }}>{tx("Send success", "সফল পাঠান")}</Button>
                <Button size="sm" variant="ghost" className={ghostOnDark} disabled={ro} onClick={() => { simulatePspEvent(pick || pending[0].id, "failed"); setPick(""); toast.info(tx("Callback payment.failed applied", "payment.failed কলব্যাক প্রয়োগ হয়েছে")); }}>{tx("Send failure", "ব্যর্থ পাঠান")}</Button>
              </div>
            </div>
          )}
        </section>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        <PlaceholderPanel status="E" title={tx("Payouts", "পেআউট")} note={tx("Seller payouts conflict with BR-012/C-02 (no money movement in the MVP) and wait for decision AP-02. Only settlement statements are kept.", "বিক্রেতা পেআউট BR-012/C-02 (এমভিপিতে অর্থ স্থানান্তর নেই)-এর সাথে সাংঘর্ষিক এবং AP-02 সিদ্ধান্তের অপেক্ষায়। শুধু সেটেলমেন্ট বিবরণী রাখা হয়।")} />
        <SimNotice>{tx("Payments, callbacks and refunds are simulated. Commission rate is a sample (10%, pending TBD-06 / AP-11).", "পেমেন্ট, কলব্যাক ও রিফান্ড অনুকরণ। কমিশন হার নমুনা (১০%, TBD-06 / AP-11-এর অপেক্ষায়)।")}</SimNotice>
      </div>
      <FnFooter id="D13" />
    </div>
  );
}
