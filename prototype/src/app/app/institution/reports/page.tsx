"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { CalendarClock, Download, Printer } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Funnel } from "@/components/charts";
import { LogoMark } from "@/components/shared/logo";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { audit, outbox } from "@/services/core";
import { programmeMetrics } from "@/services/outcomes";
import { coursePct } from "@/services/academy";
import { downloadText, toCsv } from "@/lib/download";

/** L-33 Sponsor / programme report with export (FR-ANL-002/003; outcome = first verified transaction). */
export default function SponsorReports() {
  const { tx, L, num, bdt, pct, date } = useI18n();
  const { org, user } = useSession();
  const st = useApp();
  const progs = st.programmes.filter((p) => p.orgId === org?.id);
  const [pid, setPid] = useState<string>("all");
  const ids = pid === "all" ? progs.map((p) => p.id) : [pid];
  const m = programmeMetrics(st, ids);
  const rows = m.learnerIds.map((u) => {
    const usr = st.users.find((x) => x.id === u)!;
    const e = m.ens.find((x) => x.userId === u)!;
    const c = st.courses.find((x) => x.id === e.courseId)!;
    const sales = m.sellerOrders.filter((o) => o.sellerId === u);
    return { id: u, name: usr.name, nameBn: usr.nameBn, district: usr.district, course: c.title.en, progress: coursePct(c, e.completedLessons), status: e.status, cert: st.certificates.some((x) => x.userId === u && x.courseId === c.id && x.status === "valid"), listed: st.listings.some((l) => l.sellerId === u && l.status === "published"), sales: sales.length, gmv: sales.reduce((a, o) => a + o.amount, 0) };
  });
  function exportCsv() {
    downloadText(`sponsor-report-${new Date().toISOString().slice(0, 10)}.csv`, toCsv([["Learner", "District", "Course", "Progress %", "Status", "Certified", "Listed", "Verified sales", "Sales value BDT (sample)"], ...rows.map((r) => [r.name, r.district, r.course, r.progress, r.status, r.cert ? "yes" : "no", r.listed ? "yes" : "no", r.sales, r.gmv])]));
    audit("report.export", "programme", ids.join(","), { detail: "csv" });
    toast.success(tx("CSV downloaded", "CSV নামানো হয়েছে"), tx("Contains sample data only.", "শুধু নমুনা ডেটা।"));
  }
  return (
    <div>
      <PageHeader title={tx("Sponsor reports", "স্পনসর রিপোর্ট")} subtitle={tx("Outcomes your funding produced, ready to share.", "আপনার অর্থায়নের ফলাফল, শেয়ারের জন্য প্রস্তুত।")}
        actions={<div className="flex flex-wrap gap-2 print:hidden">
          <Select aria-label={tx("Programme", "কর্মসূচি")} className="w-56" value={pid} onChange={(e) => setPid(e.target.value)}><option value="all">{tx("All programmes", "সব কর্মসূচি")}</option>{progs.map((p) => <option key={p.id} value={p.id}>{L(p.name)}</option>)}</Select>
          <Button variant="secondary" onClick={() => { outbox("email", user!.email, "report_schedule", "Monthly sponsor report", "Scheduled monthly report (DEMO, not sent)"); toast.success(tx("Monthly email scheduled", "মাসিক ইমেইল নির্ধারিত"), tx("Simulated: written to the outbox only.", "সিমুলেটেড: শুধু আউটবক্সে লেখা।"), true); }}><CalendarClock className="h-4 w-4" />{tx("Schedule", "নির্ধারণ")}</Button>
          <Button variant="secondary" onClick={exportCsv}><Download className="h-4 w-4" />CSV</Button>
          <Button onClick={() => { audit("report.export", "programme", ids.join(","), { detail: "print" }); window.print(); }}><Printer className="h-4 w-4" />{tx("Print / PDF", "প্রিন্ট / PDF")}</Button>
        </div>} />
      <SimNotice className="mb-4 print:hidden">{tx("All numbers are computed from the prototype's sample data. They are not real programme results.", "সব সংখ্যা প্রোটোটাইপের নমুনা ডেটা থেকে হিসাব করা। এগুলো আসল ফলাফল নয়।")}</SimNotice>
      <motion.div key={pid} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="p-6 sm:p-8">
          <div className="flex items-start justify-between border-b border-line pb-5"><div><LogoMark size={34} /><p className="mt-3 text-[20px] font-semibold text-ink-900">{pid === "all" ? tx("Programme outcomes report", "কর্মসূচির ফলাফল রিপোর্ট") : L(progs.find((p) => p.id === pid)!.name)}</p><p className="text-[13px] text-ink-500">{org ? L(org.name) : ""} · {tx("Generated", "তৈরি")} {date(new Date().toISOString(), "long")}</p></div><span className="rounded bg-gold-50 px-2 py-1 text-[11px] font-bold text-gold-700">DEMO · {tx("sample data", "নমুনা ডেটা")}</span></div>
          <div className="grid grid-cols-2 gap-4 py-6 sm:grid-cols-4">
            {[[tx("Beneficiaries", "উপকারভোগী"), num(m.enrolled)], [tx("Avg attendance", "গড় উপস্থিতি"), pct(m.attendance)], [tx("Certified", "সনদপ্রাপ্ত"), num(m.certified)], [tx("First verified sale", "প্রথম যাচাইকৃত বিক্রি"), num(m.firstTxn)]].map(([k, v]) => <div key={k}><p className="text-[12px] text-ink-500">{k}</p><p className="text-[24px] font-semibold text-ink-900 tabular">{v}</p></div>)}
          </div>
          <div className="grid grid-cols-1 gap-6 border-t border-line pt-6 lg:grid-cols-2">
            <div><p className="mb-3 text-[14px] font-semibold">{tx("Outcome chain", "ফলাফল শৃঙ্খল")}</p><Funnel format={num} steps={[{ label: tx("Enrolled", "নিবন্ধিত"), value: m.enrolled }, { label: tx("Completed", "সম্পন্ন"), value: m.completed }, { label: tx("Certified", "সনদপ্রাপ্ত"), value: m.certified }, { label: tx("Listed", "লিস্টেড"), value: m.listed }, { label: tx("First sale", "প্রথম বিক্রি"), value: m.firstTxn }]} /></div>
            <div className="space-y-2 text-[13px] text-ink-700"><p className="text-[14px] font-semibold text-ink-900">{tx("Notes for the sponsor", "স্পনসরের জন্য নোট")}</p><p>{tx(`Learners' verified marketplace sales total ${bdt(m.gmv)} (gross order value, not platform revenue).`, `শিক্ষার্থীদের যাচাইকৃত মার্কেটপ্লেস বিক্রি মোট ${bdt(m.gmv)} (মোট অর্ডার মূল্য, প্ল্যাটফর্মের আয় নয়)।`)}</p><p>{tx("A sale counts only after a payment-provider confirmation, never on a button click.", "পেমেন্ট-প্রোভাইডারের নিশ্চিতকরণের পরেই বিক্রি গণনা হয়, বাটন ক্লিকে নয়।")}</p><p>{tx(`${m.withdrawn} learner(s) withdrew.`, `${num(m.withdrawn)} জন প্রত্যাহার করেছেন।`)}</p><p className="text-ink-400">{tx("Employment outcomes are not tracked in the MVP (App F 'employment' = C).", "MVP-তে কর্মসংস্থান ফলাফল ট্র্যাক হয় না (App F 'employment' = C)।")}</p></div>
          </div>
          <div className="mt-6 overflow-x-auto border-t border-line pt-6">
            <table className="w-full text-[12.5px]"><thead><tr className="text-left text-ink-500"><th className="py-2 pr-3 font-medium">{tx("Learner", "শিক্ষার্থী")}</th><th className="pr-3 font-medium">{tx("District", "জেলা")}</th><th className="pr-3 text-right font-medium">{tx("Progress", "অগ্রগতি")}</th><th className="pr-3 font-medium">{tx("Certified", "সনদ")}</th><th className="pr-3 font-medium">{tx("Listed", "লিস্টেড")}</th><th className="text-right font-medium">{tx("Verified sales", "যাচাইকৃত বিক্রি")}</th></tr></thead>
              <tbody className="divide-y divide-line">{rows.map((r) => <tr key={r.id}><td className="py-2 pr-3 font-medium text-ink-900">{L({ en: r.name, bn: r.nameBn })}</td><td className="pr-3">{r.district}</td><td className="pr-3 text-right tabular">{num(r.progress)}%</td><td className="pr-3">{r.cert ? "✓" : "—"}</td><td className="pr-3">{r.listed ? "✓" : "—"}</td><td className="text-right tabular">{r.sales ? `${num(r.sales)} · ${bdt(r.gmv)}` : "—"}</td></tr>)}</tbody>
            </table>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
