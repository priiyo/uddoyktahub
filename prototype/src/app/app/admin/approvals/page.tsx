"use client";
import Link from "next/link";
import { BookOpen, Check, Percent, Undo2, X } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { decideFee } from "@/services/billing";

/** X-09 Approvals queue (maker-checker) for sensitive changes: fee changes and refunds (FR-ADM-004, FR-PAY-008). */
export default function Approvals() {
  const { tx, num, bdt, rel, L } = useI18n();
  const { user, role } = useSession();
  const st = useApp();
  if (!user) return null;
  const fee = st.config.pendingFeeChange;
  const refunds = st.refunds.filter((r) => r.status === "requested");
  const name = (id: string) => st.users.find((u) => u.id === id)?.name ?? id;
  const courses = st.courses.filter((c) => c.status === "review");
  const articles = st.articles.filter((a) => a.status === "review");
  const items = (fee ? 1 : 0) + refunds.length + courses.length + articles.length;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={tx("Approvals", "অনুমোদন")} subtitle={tx("Sensitive changes need a second person. You cannot approve your own request.", "সংবেদনশীল পরিবর্তনে দ্বিতীয় ব্যক্তি লাগে। নিজের অনুরোধ নিজে অনুমোদন করা যায় না।")} />
      <SimNotice className="mb-4">{tx("Which actions need maker-checker is a blueprint working assumption (fee changes, refunds). Final list pending AP-08.", "কোন কাজে মেকার-চেকার লাগবে তা ব্লুপ্রিন্টের কার্যকর অনুমান (ফি পরিবর্তন, রিফান্ড)। চূড়ান্ত তালিকা AP-08-এর অপেক্ষায়।")}</SimNotice>
      {items === 0 && <EmptyState title={tx("Nothing waiting", "অপেক্ষমাণ কিছু নেই")} />}
      <div className="space-y-3">
        {fee && (
          <Card className="flex flex-wrap items-center gap-4 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold-50 text-gold-700"><Percent className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1"><p className="font-semibold text-ink-900">{tx(`Commission ${st.config.commissionPct}% → ${fee.value}%`, `কমিশন ${num(st.config.commissionPct)}% → ${num(fee.value)}%`)}</p><p className="text-[12.5px] text-ink-500">{tx("Requested by", "অনুরোধকারী")} {name(fee.by)} · {rel(fee.at)}</p></div>
            {fee.by === user.id ? <span className="rounded bg-ink-100 px-2 py-1 text-[12px] text-ink-600">{tx("Your request. Another approver is needed.", "আপনার অনুরোধ। অন্য অনুমোদনকারী দরকার।")}</span> : <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => { decideFee(false); toast.info(tx("Fee change rejected", "ফি পরিবর্তন নাকচ")); }}><X className="h-4 w-4" />{tx("Reject", "নাকচ")}</Button><Button size="sm" onClick={() => { decideFee(true); toast.success(tx("Fee change approved. Applies to new orders.", "ফি পরিবর্তন অনুমোদিত। নতুন অর্ডারে প্রযোজ্য।")); }}><Check className="h-4 w-4" />{tx("Approve", "অনুমোদন")}</Button></div>}
          </Card>
        )}
        {courses.map((c) => (
          <Card key={c.id} className="flex flex-wrap items-center gap-4 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#eceefb] text-[#3c4aa8]"><BookOpen className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1"><p className="font-semibold text-ink-900">{tx(`Course: ${L(c.title)}`, `কোর্স: ${L(c.title)}`)}</p><p className="text-[12.5px] text-ink-500">{tx("Submitted for review", "পর্যালোচনায় জমা")} · {name(c.trainerId)}{c.submittedAt ? ` · ${rel(c.submittedAt)}` : ""}</p></div>
            {role === "ADM" ? <Link href={`/app/content/courses/${c.id}/edit`}><Button size="sm" variant="secondary">{tx("Review", "পর্যালোচনা")}</Button></Link> : <span className="rounded bg-ink-100 px-2 py-1 text-[12px] text-ink-600">{tx("Platform admin reviews courses", "কোর্স পর্যালোচনা করেন প্ল্যাটফর্ম অ্যাডমিন")}</span>}
          </Card>
        ))}
        {articles.map((a) => (
          <Card key={a.id} className="flex flex-wrap items-center gap-4 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><BookOpen className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1"><p className="font-semibold text-ink-900">{tx(`Article: ${L(a.title)}`, `নিবন্ধ: ${L(a.title)}`)}</p><p className="text-[12.5px] text-ink-500">{tx("Submitted for review", "পর্যালোচনায় জমা")}{a.submittedBy ? ` · ${name(a.submittedBy)}` : ""}{a.submittedAt ? ` · ${rel(a.submittedAt)}` : ""}</p></div>
            {role === "ADM" ? <Link href={`/app/content/articles/${a.id}`}><Button size="sm" variant="secondary">{tx("Review", "পর্যালোচনা")}</Button></Link> : <span className="rounded bg-ink-100 px-2 py-1 text-[12px] text-ink-600">{tx("Platform admin reviews articles", "নিবন্ধ পর্যালোচনা করেন প্ল্যাটফর্ম অ্যাডমিন")}</span>}
          </Card>
        ))}
        {refunds.map((r) => (
          <Card key={r.id} className="flex flex-wrap items-center gap-4 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-info-50 text-info-700"><Undo2 className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1"><p className="font-semibold text-ink-900">{tx(`Refund ${r.code} · ${bdt(r.amount)}`, `রিফান্ড ${r.code} · ${bdt(r.amount)}`)}</p><p className="text-[12.5px] text-ink-500">{r.reason} · {name(r.requestedBy)} · {rel(r.createdAt)}</p></div>
            <Link href="/app/finance/refunds"><Button size="sm" variant="secondary">{tx("Review", "পর্যালোচনা")}</Button></Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
