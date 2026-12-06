"use client";
import { useState } from "react";
import { FileDown, Printer } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { isPaidOrder, lastMonths } from "@/services/metrics";
import { downloadText, toCsv } from "@/lib/download";
import { audit } from "@/services/core";

/** F-15 Finance reports: revenue by stream, commission, refunds, VAT; CSV and print (FR-ANL-004, FR-PAY-006). GMV is shown separately and never counted as revenue. */
export default function FinanceReports() {
  const { tx, bdt, date, num } = useI18n();
  const st = useApp();
  const months = lastMonths(6);
  const [period, setPeriod] = useState(months[months.length - 1]);
  const inP = (d: string) => period === "all" || d.slice(0, 7) === period;
  const orders = st.orders.filter((o) => isPaidOrder(o.status) && inP(o.createdAt));
  const gmv = orders.reduce((a, o) => a + o.amount, 0);
  const commission = orders.reduce((a, o) => a + Math.round((o.amount * o.feePct) / 100), 0);
  const inv = st.invoices.filter((i) => i.status === "paid" && i.kind !== "order" && inP(i.issuedAt));
  const subs = inv.filter((i) => i.kind === "subscription").reduce((a, i) => a + i.amount, 0);
  const prog = inv.filter((i) => i.kind === "cohort").reduce((a, i) => a + i.amount, 0);
  const pkg = inv.filter((i) => i.kind === "package").reduce((a, i) => a + i.amount, 0);
  const vat = inv.reduce((a, i) => a + i.vat, 0);
  const refunds = st.refunds.filter((r) => r.status === "processed" && inP(r.createdAt));
  const refundAmt = refunds.reduce((a, r) => a + r.amount, 0);
  const revenue = commission + subs + prog + pkg;
  const rows: [string, number, string][] = [
    [tx("Commission on paid orders", "পরিশোধিত অর্ডারে কমিশন"), commission, tx(`${num(orders.length)} orders`, `${num(orders.length)}টি অর্ডার`)],
    [tx("Subscriptions", "সাবস্ক্রিপশন"), subs, ""],
    [tx("Sponsored programmes", "স্পনসর কর্মসূচি"), prog, ""],
    [tx("SME packages", "এসএমই প্যাকেজ"), pkg, ""],
  ];
  const label = period === "all" ? tx("All time", "সব সময়") : date(`${period}-01`, "month");
  const csv = () => { downloadText(`finance-${period}.csv`, toCsv([["Line", "BDT"], ...rows.map((r) => [r[0], r[1]]), ["Platform revenue (excl. VAT)", revenue], ["VAT collected", vat], ["Refunds processed", refundAmt], ["GMV (memo, not revenue)", gmv], ["Note", "DEMO sample data"]])); audit("report.export", "finance", period); toast.success(tx("CSV downloaded", "সিএসভি ডাউনলোড হয়েছে")); };
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={tx("Finance reports", "আর্থিক রিপোর্ট")} subtitle={tx("Platform revenue by stream for a period. GMV is a memo line, not revenue.", "একটি সময়ের স্ট্রিমভিত্তিক প্ল্যাটফর্ম আয়। জিএমভি শুধু তথ্য, আয় নয়।")}
        actions={<><Select aria-label={tx("Period", "সময়কাল")} value={period} onChange={(e) => setPeriod(e.target.value)} className="w-40">{[...months].reverse().map((m) => <option key={m} value={m}>{date(`${m}-01`, "month")}</option>)}<option value="all">{tx("All time", "সব সময়")}</option></Select><Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" />{tx("Print", "প্রিন্ট")}</Button><Button onClick={csv}><FileDown className="h-4 w-4" />CSV</Button></>} />
      <Card className="p-6">
        <div className="flex items-baseline justify-between"><p className="text-[16px] font-semibold text-ink-900">{tx("Revenue statement", "আয় বিবরণী")} · {label}</p><span className="rounded bg-gold-100 px-1.5 text-[10px] font-bold text-gold-800">DEMO</span></div>
        <table className="mt-4 w-full text-[13.5px]"><tbody className="divide-y divide-line">
          {rows.map(([k, v, h]) => <tr key={k}><td className="py-2.5">{k}{h && <span className="ml-2 text-[12px] text-ink-400">{h}</span>}</td><td className="py-2.5 text-right tabular">{bdt(v)}</td></tr>)}
          <tr className="font-semibold"><td className="py-3">{tx("Platform revenue (excl. VAT)", "প্ল্যাটফর্ম আয় (ভ্যাট বাদে)")}</td><td className="py-3 text-right tabular">{bdt(revenue)}</td></tr>
          <tr><td className="py-2.5 text-ink-600">{tx("VAT collected (payable, not revenue)", "আদায়কৃত ভ্যাট (প্রদেয়, আয় নয়)")}</td><td className="py-2.5 text-right tabular text-ink-600">{bdt(vat)}</td></tr>
          <tr><td className="py-2.5 text-ink-600">{tx(`Refunds processed (${refunds.length})`, `প্রক্রিয়াকৃত রিফান্ড (${num(refunds.length)})`)}</td><td className="py-2.5 text-right tabular text-ink-600">{bdt(refundAmt)}</td></tr>
          <tr className="bg-ink-50/60"><td className="px-2 py-2.5 text-ink-600">{tx("Memo: GMV through paid orders (sellers' money, not revenue)", "তথ্য: পরিশোধিত অর্ডারে জিএমভি (বিক্রেতার টাকা, আয় নয়)")}</td><td className="px-2 py-2.5 text-right tabular text-ink-600">{bdt(gmv)}</td></tr>
        </tbody></table>
      </Card>
      <SimNotice className="mt-4">{tx("Sample data. Accounting treatment (revenue recognition, VAT) needs review by the finance lead before production.", "নমুনা ডেটা। প্রোডাকশনের আগে হিসাবরক্ষণ পদ্ধতি (আয় স্বীকৃতি, ভ্যাট) ফাইন্যান্স প্রধানের পর্যালোচনা দরকার।")}</SimNotice>
    </div>
  );
}
