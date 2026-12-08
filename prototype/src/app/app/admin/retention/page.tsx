"use client";
import Link from "next/link";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status";
import { SimNotice, StatusTag } from "@/components/ui/demo";

/** X-14 Retention and data-subject requests (FR-GOV-002/003/004). Periods are proposals awaiting legal review. */
export default function Retention() {
  const { tx, rel } = useI18n();
  const st = useApp();
  const rows: [string, string, string][] = [
    [tx("Payment, invoice and refund records", "পেমেন্ট, ইনভয়েস ও রিফান্ড রেকর্ড"), tx("Proposed 6 years", "প্রস্তাবিত ৬ বছর"), tx("Tax and audit evidence", "কর ও নিরীক্ষার প্রমাণ")],
    [tx("Audit log", "অডিট লগ"), tx("Proposed 5 years, append-only", "প্রস্তাবিত ৫ বছর, শুধু-যোগ"), "FR-ADM-005"],
    [tx("Orders and messages", "অর্ডার ও বার্তা"), tx("Proposed 3 years after completion", "সম্পন্নের পর প্রস্তাবিত ৩ বছর"), tx("Disputes and support", "বিরোধ ও সহায়তা")],
    [tx("Learning records and certificates", "শেখার রেকর্ড ও সার্টিফিকেট"), tx("Proposed while the account exists; certificates verifiable for 10 years", "অ্যাকাউন্ট থাকা পর্যন্ত প্রস্তাবিত; সার্টিফিকেট ১০ বছর যাচাইযোগ্য"), tx("Sponsor reporting", "স্পনসর রিপোর্টিং")],
    [tx("Identity documents (verification)", "পরিচয়পত্র (যাচাই)"), tx("Proposed 1 year after decision", "সিদ্ধান্তের পর প্রস্তাবিত ১ বছর"), tx("Data minimisation", "ন্যূনতম ডেটা")],
    [tx("AI prompts and outputs", "এআই প্রম্পট ও আউটপুট"), tx("Proposed 90 days", "প্রস্তাবিত ৯০ দিন"), tx("Quality review, then delete", "মান পর্যালোচনা, তারপর মুছে ফেলা")],
  ];
  const dsr = st.tickets.filter((t) => /deletion request|DSR/i.test(t.subject));
  const exports = st.audit.filter((a) => a.action.startsWith("dsr."));
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={tx("Retention and privacy requests", "সংরক্ষণ ও গোপনীয়তা অনুরোধ")} meta={<StatusTag status="C" />} />
      <SimNotice tone="info" className="mb-4">{tx("Retention periods are not set in the SRS. The values below are blueprint proposals for legal review, not approved policy. No automatic deletion runs in the DEMO.", "SRS-এ সংরক্ষণকাল নির্ধারিত নেই। নিচের মানগুলো আইনি পর্যালোচনার জন্য ব্লুপ্রিন্ট প্রস্তাব, অনুমোদিত নীতি নয়। ডেমোতে কোনো স্বয়ংক্রিয় মুছে ফেলা চলে না।")}</SimNotice>
      <Card className="overflow-x-auto"><table className="w-full min-w-[620px] text-[13px]"><thead><tr className="border-b border-line bg-ink-50/60 text-left text-[12px] text-ink-500"><th className="px-5 py-2.5 font-medium">{tx("Data", "ডেটা")}</th><th className="px-3 py-2.5 font-medium">{tx("Period", "সময়কাল")}</th><th className="px-3 py-2.5 font-medium">{tx("Why", "কেন")}</th></tr></thead><tbody className="divide-y divide-line">{rows.map((r) => <tr key={r[0]}><td className="px-5 py-2.5 font-medium text-ink-900">{r[0]}</td><td className="px-3 py-2.5">{r[1]}</td><td className="px-3 py-2.5 text-ink-500">{r[2]}</td></tr>)}</tbody></table></Card>
      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card><CardHeader title={tx("Deletion requests", "মুছে ফেলার অনুরোধ")} />{dsr.length === 0 ? <p className="px-5 pb-5 text-[13px] text-ink-500">{tx("None. Users request deletion from Account → Privacy.", "নেই। ব্যবহারকারীরা অ্যাকাউন্ট → গোপনীয়তা থেকে অনুরোধ করেন।")}</p> : <ul className="divide-y divide-line">{dsr.map((t) => <li key={t.id}><Link href={`/app/support/console?t=${t.id}`} className="flex items-center gap-2 px-5 py-2.5 text-[13px] hover:bg-ink-50"><span className="flex-1">{st.users.find((u) => u.id === t.userId)?.name} · {rel(t.createdAt)}</span><StatusBadge status={t.status} /></Link></li>)}</ul>}</Card>
        <Card><CardHeader title={tx("Data exports by users", "ব্যবহারকারীর ডেটা রপ্তানি")} />{exports.length === 0 ? <p className="px-5 pb-5 text-[13px] text-ink-500">{tx("None yet.", "এখনো নেই।")}</p> : <ul className="divide-y divide-line">{exports.map((a) => <li key={a.id} className="px-5 py-2.5 text-[13px]">{st.users.find((u) => u.id === a.actorId)?.name} · <span className="font-mono text-[12px]">{a.action}</span> · {rel(a.at)}</li>)}</ul>}</Card>
      </div>
    </div>
  );
}
