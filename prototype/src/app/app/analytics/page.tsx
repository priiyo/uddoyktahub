"use client";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Download } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/form";
import { HBars } from "@/components/charts";
import { SimNotice } from "@/components/ui/demo";
import { EmptyState } from "@/components/ui/empty";
import { downloadText, toCsv } from "@/lib/download";
import { audit } from "@/services/core";
import { isPaidOrder } from "@/services/metrics";

type Metric = "orders" | "gmv" | "enrolments" | "certificates" | "tickets" | "listings";
type Dim = "district" | "category" | "status" | "month";

/** X-23 Analytics explorer: pick a metric and a breakdown; export CSV (FR-ANL-003). */
export default function AnalyticsExplorer() {
  const { tx, num, bdt, L } = useI18n();
  const st = useApp();
  const [metric, setMetric] = useState<Metric>("gmv");
  const [dim, setDim] = useState<Dim>("district");
  const data = useMemo(() => {
    const g: Record<string, number> = {};
    const add = (k: string, v: number) => (g[k || "—"] = (g[k || "—"] ?? 0) + v);
    const userDistrict = (id: string) => st.users.find((u) => u.id === id)?.district ?? "—";
    if (metric === "orders" || metric === "gmv") st.orders.filter((o) => metric === "orders" || isPaidOrder(o.status)).forEach((o) => { const l = st.listings.find((x) => x.id === o.listingId); const k = dim === "district" ? userDistrict(o.buyerId) : dim === "category" ? l?.category ?? "rfq" : dim === "status" ? o.status : o.createdAt.slice(0, 7); add(k, metric === "gmv" ? o.amount : 1); });
    if (metric === "enrolments") st.enrollments.forEach((e) => { const c = st.courses.find((x) => x.id === e.courseId); add(dim === "district" ? userDistrict(e.userId) : dim === "category" ? c?.category ?? "" : dim === "status" ? e.status : e.enrolledAt.slice(0, 7), 1); });
    if (metric === "certificates") st.certificates.forEach((c) => add(dim === "district" ? userDistrict(c.userId) : dim === "category" ? st.courses.find((x) => x.id === c.courseId)?.category ?? "" : dim === "status" ? c.status : c.issuedAt.slice(0, 7), 1));
    if (metric === "tickets") st.tickets.forEach((t) => add(dim === "district" ? userDistrict(t.userId) : dim === "category" ? t.category : dim === "status" ? t.status : t.createdAt.slice(0, 7), 1));
    if (metric === "listings") st.listings.forEach((l) => add(dim === "district" ? l.district : dim === "category" ? l.category : dim === "status" ? l.status : l.createdAt.slice(0, 7), 1));
    return Object.entries(g).sort((a, b) => b[1] - a[1]);
  }, [st, metric, dim]);
  const fmt = metric === "gmv" ? bdt : num;
  const mLabels: Record<Metric, string> = { orders: tx("Orders (count)", "অর্ডার (সংখ্যা)"), gmv: tx("GMV, paid orders (BDT)", "GMV, পরিশোধিত অর্ডার (টাকা)"), enrolments: tx("Enrolments", "ভর্তি"), certificates: tx("Certificates", "সনদ"), tickets: tx("Support tickets", "সাপোর্ট টিকিট"), listings: tx("Listings", "লিস্টিং") };
  const dLabels: Record<Dim, string> = { district: tx("District", "জেলা"), category: tx("Category", "বিভাগ"), status: tx("Status", "অবস্থা"), month: tx("Month", "মাস") };
  return (
    <div>
      <PageHeader title={tx("Analytics explorer", "বিশ্লেষণ এক্সপ্লোরার")} subtitle={tx("Slice prototype data by any breakdown and export it.", "প্রোটোটাইপ ডেটা যেকোনো ভাগে দেখুন ও এক্সপোর্ট করুন।")} actions={<Button variant="secondary" onClick={() => { downloadText(`analytics-${metric}-by-${dim}.csv`, toCsv([[dLabels[dim], mLabels[metric]], ...data])); audit("analytics.export", "report", `${metric}/${dim}`); }}><Download className="h-4 w-4" />CSV</Button>} />
      <Card className="mb-5 grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
        <Field label={tx("Metric", "মেট্রিক")}><Select value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>{(Object.keys(mLabels) as Metric[]).map((m) => <option key={m} value={m}>{mLabels[m]}</option>)}</Select></Field>
        <Field label={tx("Break down by", "ভাগ করুন")}><Select value={dim} onChange={(e) => setDim(e.target.value as Dim)}>{(Object.keys(dLabels) as Dim[]).map((d) => <option key={d} value={d}>{dLabels[d]}</option>)}</Select></Field>
      </Card>
      <motion.div key={metric + dim} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-5"><p className="mb-4 text-[14px] font-semibold">{mLabels[metric]} · {dLabels[dim]}</p>{data.length ? <HBars items={data.slice(0, 12).map(([k, v]) => ({ label: k, value: v }))} format={fmt} /> : <EmptyState compact title={tx("No data", "ডেটা নেই")} />}</Card>
        <Card className="overflow-hidden"><table className="w-full text-[13px]"><thead className="bg-ink-50 text-left text-ink-500"><tr><th className="px-4 py-2 font-medium">{dLabels[dim]}</th><th className="px-4 py-2 text-right font-medium">{mLabels[metric]}</th></tr></thead><tbody className="divide-y divide-line">{data.map(([k, v]) => <tr key={k}><td className="px-4 py-2">{k}</td><td className="px-4 py-2 text-right tabular">{fmt(v)}</td></tr>)}</tbody></table></Card>
      </motion.div>
      <SimNotice className="mt-5">{tx("Sample data only. Personal data is aggregated; no individual is shown.", "শুধু নমুনা ডেটা। ব্যক্তিগত ডেটা সমষ্টিগত; কোনো ব্যক্তিকে দেখানো হয় না।")}</SimNotice>
    </div>
  );
}
