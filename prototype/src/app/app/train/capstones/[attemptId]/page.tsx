"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { CheckCircle2, FileText, RotateCcw } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader, KeyValue } from "@/components/shared/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/form";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { canMarkSubmission } from "@/lib/access";
import { toast } from "@/components/ui/toast";
import { gradeSubmission } from "@/services/academy";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";

const RUBRIC = [
  { k: "customer", en: "Clear target customer", bn: "স্পষ্ট লক্ষ্য গ্রাহক" },
  { k: "offer", en: "Specific, deliverable offer", bn: "নির্দিষ্ট ও বাস্তবায়নযোগ্য অফার" },
  { k: "price", en: "Justified price", bn: "যুক্তিসংগত দাম" },
  { k: "channel", en: "Plan for first 3 buyers", bn: "প্রথম ৩ ক্রেতার পরিকল্পনা" },
];

/** L-12 Capstone review with a sample rubric (rubric criteria = working assumption). */
export default function CapstoneReview() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const { tx, L, num, dateTime } = useI18n();
  const { role, user, session } = useSession();
  const who = { userId: user?.id, role, orgId: session.orgId };
  const router = useRouter();
  const st = useApp();
  const s = st.submissions.find((x) => x.id === attemptId);
  const [marks, setMarks] = useState<Record<string, number>>({ customer: 20, offer: 20, price: 20, channel: 20 });
  const [fb, setFb] = useState(s?.feedback ?? "");
  if (!s) return <EmptyState title={tx("Capstone not found", "ক্যাপস্টোন পাওয়া যায়নি")} />;
  if (!canMarkSubmission(st, attemptId, who)) return <EmptyState kind="lock" title={tx("Capstone not found", "ক্যাপস্টোন পাওয়া যায়নি")} body={tx("Only the course trainer can review this capstone.", "শুধু কোর্সের প্রশিক্ষক এই ক্যাপস্টোন দেখতে পারবেন।")} />;
  const u = st.users.find((x) => x.id === s.userId)!;
  const c = st.courses.find((x) => x.id === s.courseId)!;
  const total = Object.values(marks).reduce((a, b) => a + b, 0);
  function done(returned: boolean) {
    if (fb.trim().length < 5) return toast.error(tx("Add written feedback first", "আগে লিখিত মতামত দিন"));
    gradeSubmission(s!.id, total, fb.trim(), returned);
    toast.success(returned ? tx("Returned for changes", "পরিবর্তনের জন্য ফেরত") : tx("Capstone approved", "ক্যাপস্টোন অনুমোদিত"), returned ? undefined : tx("The learner can now turn it into a Business Studio offer.", "শিক্ষার্থী এখন এটি বিজনেস স্টুডিও অফারে রূপান্তর করতে পারবেন।"));
    router.push("/app/train/marking");
  }
  return (
    <div>
      <PageHeader crumbs={[{ label: tx("Marking", "মূল্যায়ন"), href: "/app/train/marking" }, { label: tx("Capstone", "ক্যাপস্টোন") }]} title={tx(`Capstone review: ${u.name}`, `ক্যাপস্টোন পর্যালোচনা: ${u.nameBn}`)} meta={<StatusBadge status={s.status} />} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader title={tx("Submission", "জমা")} icon={<FileText className="h-4 w-4" />} />
          <div className="space-y-4 px-5 pb-5">
            <div className="flex items-center gap-3"><Avatar src={u.photo} name={u.name} hue={u.avatarHue} /><div className="text-[13px]"><p className="font-medium">{u.name}</p><p className="text-ink-500">{L(c.title)} · {dateTime(s.submittedAt)}</p></div></div>
            <p className="rounded-md bg-ink-50 p-4 text-[14px] leading-relaxed text-ink-800">{s.text}</p>
            {s.fileName && <div className="flex items-center gap-3 rounded-md border border-line p-3"><FileText className="h-8 w-8 text-danger-600" /><div className="flex-1 text-[13px]"><p className="font-medium">{s.fileName}</p><p className="text-ink-500">{tx("Scanned: clean (DEMO)", "স্ক্যান: নিরাপদ (DEMO)")}</p></div><Button size="sm" variant="secondary" onClick={() => toast.info(tx("Preview not available", "প্রিভিউ নেই"), tx("Sample files have no content in the prototype.", "প্রোটোটাইপে নমুনা ফাইলে কনটেন্ট নেই।"), true)}>{tx("Preview", "প্রিভিউ")}</Button></div>}
            <KeyValue items={[{ k: tx("Course", "কোর্স"), v: L(c.title) }, { k: tx("Previous score", "আগের স্কোর"), v: s.score !== undefined ? num(s.score) : "—" }]} />
          </div>
        </Card>
        <Card className="h-fit lg:sticky lg:top-20">
          <CardHeader title={tx("Rubric", "রুব্রিক")} subtitle={tx("Sample criteria · working assumption", "নমুনা মানদণ্ড · কার্যকর অনুমান")} />
          <div className="space-y-4 px-5 pb-5">
            {RUBRIC.map((r) => (
              <div key={r.k}>
                <div className="flex justify-between text-[13px]"><span className="font-medium text-ink-800">{L({ en: r.en, bn: r.bn })}</span><span className="tabular text-ink-500">{num(marks[r.k])}/{num(25)}</span></div>
                <div className="mt-1.5 flex gap-1">{[5, 10, 15, 20, 25].map((v) => <button key={v} disabled={role === "AUD"} aria-label={`${r.en} ${v}`} onClick={() => setMarks({ ...marks, [r.k]: v })} className={cn("h-2 flex-1 rounded-full transition-colors", marks[r.k] >= v ? "bg-brand-600" : "bg-ink-100 hover:bg-ink-200")} />)}</div>
              </div>
            ))}
            <motion.div key={total} initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="flex items-baseline justify-between rounded-md bg-brand-50 px-4 py-3"><span className="text-[13px] font-medium text-brand-800">{tx("Total", "মোট")}</span><span className="text-[24px] font-semibold text-brand-800 tabular">{num(total)}/{num(100)}</span></motion.div>
            <Field label={tx("Feedback", "মতামত")} htmlFor="cfb"><Textarea id="cfb" rows={4} value={fb} onChange={(e) => setFb(e.target.value)} /></Field>
            {role !== "AUD" && <div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={() => done(true)}><RotateCcw className="h-4 w-4" />{tx("Return", "ফেরত")}</Button><Button className="flex-1" onClick={() => done(false)}><CheckCircle2 className="h-4 w-4" />{tx("Approve", "অনুমোদন")}</Button></div>}
          </div>
        </Card>
      </div>
    </div>
  );
}
