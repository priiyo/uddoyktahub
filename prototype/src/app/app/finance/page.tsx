"use client";
import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, CreditCard, Percent, Receipt, RefreshCcw, Zap } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { SimNotice, StatusTag } from "@/components/ui/demo";
import { AreaChart, Donut, Legend } from "@/components/charts";
import { toast } from "@/components/ui/toast";
import { isPaidOrder, lastMonths } from "@/services/metrics";
import { simulatePspEvent } from "@/services/billing";
import { isReadOnly } from "@/lib/rbac";
import { METHOD_LABEL } from "@/components/shared/payment-bits";

/** D13 Payment & Finance: payments (B), commissions (A), settlements (A), refunds (B), payouts (E, AP-02) + blueprint addition: simulated PSP status changes. */
export default function FinanceHome() {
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
  const byMethod = Object.entries(ok.reduce<Record<string, number>>((a, p) => ({ ...a, [p.method]: (a[p.method] ?? 0) + p.amount }), {}));
  const colors = ["#1d7a65", "#2563a8", "#c98a1b", "#7a4800", "#8a8fa3"];
  return (
    <div>
      <DashHeader id="D13" subtitle={tx("Payments confirmed by the provider, platform revenue, refunds and statements. GMV is not revenue.", "প্রোভাইডার-নিশ্চিত পেমেন্ট, প্ল্যাটফর্মের আয়, রিফান্ড ও বিবরণী। জিএমভি আয় নয়।")} actions={<Link href="/app/finance/reports"><Button variant="secondary"><Receipt className="h-4 w-4" />{tx("Reports", "রিপোর্ট")}</Button></Link>} />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("GMV (paid orders)", "জিএমভি (পরিশোধিত অর্ডার)")} value={gmv} format={bdt} icon={<CreditCard />} hint={tx("not revenue", "আয় নয়")} />
        <StatCard label={tx("Commission revenue", "কমিশন আয়")} value={commission} format={bdt} icon={<Percent />} tone="#16794a" />
        <StatCard label={tx("Subscription & programme revenue", "সাবস্ক্রিপশন ও কর্মসূচি আয়")} value={subsRev} format={bdt} icon={<Receipt />} tone="#2563a8" hint={tx("excl. VAT", "ভ্যাট বাদে")} />
        <StatCard label={tx("Unreconciled payments", "রিকনসাইল বাকি")} value={unrec.length} format={num} icon={<RefreshCcw />} tone="#9a5b00" />
      </Stagger>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <p className="font-semibold text-ink-900">{tx("Verified payments by month", "মাসভিত্তিক যাচাইকৃত পেমেন্ট")}</p>
          <div className="mt-3"><AreaChart labels={months.map((m) => date(`${m}-01`, "month"))} series={[{ name: tx("Payments", "পেমেন্ট"), values: months.map((m) => ok.filter((p) => p.createdAt.slice(0, 7) === m).reduce((a, p) => a + p.amount, 0)) }, { name: tx("Commission", "কমিশন"), values: months.map((m) => ok.filter((p) => p.createdAt.slice(0, 7) === m).reduce((a, p) => a + p.fee, 0)), color: "#c98a1b" }]} format={bdt} height={200} /></div>
        </Card>
        <Card className="p-5">
          <p className="font-semibold text-ink-900">{tx("By method", "পদ্ধতি অনুযায়ী")}</p>
          <div className="mt-3 flex justify-center"><Donut data={byMethod.map(([k, v], i) => ({ label: L(METHOD_LABEL[k as keyof typeof METHOD_LABEL]), value: v, color: colors[i % colors.length] }))} center={<span className="text-[12px] text-ink-500">{num(ok.length)}</span>} /></div>
          <div className="mt-3"><Legend items={byMethod.map(([k, v], i) => ({ label: L(METHOD_LABEL[k as keyof typeof METHOD_LABEL]), value: bdt(v), color: colors[i % colors.length] }))} /></div>
        </Card>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title={tx("Needs attention", "মনোযোগ প্রয়োজন")} />
          <ul className="divide-y divide-line text-[13px]">
            <li><Link href="/app/finance/refunds" className="flex items-center gap-3 px-5 py-3 hover:bg-ink-50/60"><AlertTriangle className="h-4 w-4 text-warning-600" /><span className="flex-1">{tx(`${refundsOpen.length} refunds waiting (maker-checker)`, `${num(refundsOpen.length)}টি রিফান্ড অপেক্ষমাণ (মেকার-চেকার)`)}</span></Link></li>
            <li><Link href="/app/finance/reconciliation" className="flex items-center gap-3 px-5 py-3 hover:bg-ink-50/60"><RefreshCcw className="h-4 w-4 text-info-600" /><span className="flex-1">{tx(`${unrec.length} payments to reconcile`, `${num(unrec.length)}টি পেমেন্ট রিকনসাইল বাকি`)}</span></Link></li>
            <li><Link href="/app/finance/transactions" className="flex items-center gap-3 px-5 py-3 hover:bg-ink-50/60"><CreditCard className="h-4 w-4 text-danger-600" /><span className="flex-1">{tx(`${failed} failed and ${pending.length} pending payments`, `${num(failed)}টি ব্যর্থ ও ${num(pending.length)}টি অপেক্ষমাণ পেমেন্ট`)}</span></Link></li>
            {st.config.pendingFeeChange && <li><Link href="/app/admin/approvals" className="flex items-center gap-3 px-5 py-3 hover:bg-ink-50/60"><Percent className="h-4 w-4 text-gold-700" /><span className="flex-1">{tx(`Fee change to ${st.config.pendingFeeChange.value}% awaiting second approver`, `${num(st.config.pendingFeeChange.value)}% ফি পরিবর্তন দ্বিতীয় অনুমোদনের অপেক্ষায়`)}</span></Link></li>}
            <li><Link href="/app/finance/adjustments" className="flex items-center gap-3 px-5 py-3 hover:bg-ink-50/60"><Receipt className="h-4 w-4 text-ink-500" /><span className="flex-1">{tx(`${st.settlements.filter((s) => s.status !== "settled").length} open settlement statements`, `${num(st.settlements.filter((s) => s.status !== "settled").length)}টি খোলা সেটেলমেন্ট বিবরণী`)}</span></Link></li>
          </ul>
        </Card>
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-2"><Zap className="h-4 w-4 text-gold-600" /><p className="font-semibold text-ink-900">{tx("PSP simulator", "পিএসপি সিমুলেটর")}</p><StatusTag status="B" /><span className="rounded bg-ink-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-ink-600">{tx("Blueprint addition", "ব্লুপ্রিন্ট সংযোজন")}</span></div>
          <p className="mt-1 text-[12.5px] text-ink-500">{tx("Send a verified provider callback for a pending payment, to show how statuses change. Not an SRS requirement; a prototype demo device.", "অপেক্ষমাণ পেমেন্টে যাচাইকৃত প্রোভাইডার কলব্যাক পাঠান, অবস্থা কীভাবে বদলায় দেখতে। SRS চাহিদা নয়; প্রোটোটাইপ ডেমো উপকরণ।")}</p>
          {pending.length === 0 ? <p className="mt-3 flex items-center gap-2 text-[13px] text-success-700"><CheckCircle2 className="h-4 w-4" />{tx("No pending payments.", "কোনো অপেক্ষমাণ পেমেন্ট নেই।")}</p> : (
            <div className="mt-3 space-y-2">
              <select aria-label={tx("Pending payment", "অপেক্ষমাণ পেমেন্ট")} className="h-9 w-full rounded-md border border-line bg-surface px-2 text-[13px]" value={pick || pending[0].id} onChange={(e) => setPick(e.target.value)}>{pending.map((p) => <option key={p.id} value={p.id}>{p.code} · {bdt(p.amount)} · {dateTime(p.createdAt)}</option>)}</select>
              <div className="flex gap-2">
                <Button size="sm" disabled={ro} onClick={() => { simulatePspEvent(pick || pending[0].id, "succeeded"); setPick(""); toast.success(tx("Callback payment.succeeded applied", "payment.succeeded কলব্যাক প্রয়োগ হয়েছে")); }}>{tx("Send success", "সফল পাঠান")}</Button>
                <Button size="sm" variant="secondary" disabled={ro} onClick={() => { simulatePspEvent(pick || pending[0].id, "failed"); setPick(""); toast.info(tx("Callback payment.failed applied", "payment.failed কলব্যাক প্রয়োগ হয়েছে")); }}>{tx("Send failure", "ব্যর্থ পাঠান")}</Button>
              </div>
            </div>
          )}
        </Card>
      </div>
      <Card className="mt-5">
        <CardHeader title={tx("Latest payments", "সাম্প্রতিক পেমেন্ট")} action={<Link href="/app/finance/transactions" className="text-[13px] font-medium text-brand-700 hover:underline">{tx("All transactions", "সব লেনদেন")}</Link>} />
        <ul className="divide-y divide-line">{[...st.payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map((p) => <li key={p.id}><Link href={`/app/payments/${p.id}`} className="flex items-center gap-3 px-5 py-2.5 text-[13px] hover:bg-ink-50/60"><span className="flex-1"><b className="font-medium text-ink-900">{p.code}</b><span className="block text-[11.5px] text-ink-400">{L(METHOD_LABEL[p.method])} · {dateTime(p.createdAt)}</span></span><span className="tabular">{bdt(p.amount)}</span><StatusBadge status={p.status} /></Link></li>)}</ul>
      </Card>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <PlaceholderPanel status="E" title={tx("Payouts", "পেআউট")} note={tx("Seller payouts conflict with BR-012/C-02 (no money movement in the MVP) and wait for decision AP-02. Only settlement statements are kept.", "বিক্রেতা পেআউট BR-012/C-02 (এমভিপিতে অর্থ স্থানান্তর নেই)-এর সাথে সাংঘর্ষিক এবং AP-02 সিদ্ধান্তের অপেক্ষায়। শুধু সেটেলমেন্ট বিবরণী রাখা হয়।")} />
        <SimNotice>{tx("Payments, callbacks and refunds are simulated. Commission rate is a sample (10%, pending TBD-06 / AP-11).", "পেমেন্ট, কলব্যাক ও রিফান্ড অনুকরণ। কমিশন হার নমুনা (১০%, TBD-06 / AP-11-এর অপেক্ষায়)।")}</SimNotice>
      </div>
    </div>
  );
}
