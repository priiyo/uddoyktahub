"use client";
import { useParams } from "next/navigation";
import { Lock } from "lucide-react";
import { useI18n } from "@/i18n";
import { CourseFrame } from "@/components/academy/course-frame";
import { SubmissionForm } from "@/components/academy/submission-form";
import { coursePct } from "@/services/academy";

const UNLOCK = 60; // working assumption: capstone opens at 60% course progress

/** L-05 Capstone (CP/FS "capstone → offer" chain; FR-LMS-010/011). Reviewed by the trainer at L-12. */
export default function CapstonePage() {
  const { courseId } = useParams<{ courseId: string }>();
  const { tx, L, num } = useI18n();
  return (
    <CourseFrame courseId={courseId} active="capstone">
      {({ c, e }) => {
        const pct = coursePct(c, e?.completedLessons ?? []);
        if (!e || pct < UNLOCK)
          return (
            <section className="flex flex-col items-center rounded-[24px] border border-black/[0.05] bg-surface px-6 py-12 text-center shadow-[0_1px_2px_rgba(16,48,42,0.04),0_16px_36px_-20px_rgba(16,48,42,0.18)]">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#eaf2ee]"><Lock className="h-6 w-6 text-brand-700" /></span>
              <p className="mt-4 text-[12.5px] font-medium text-brand-700">{tx("Capstone project", "ক্যাপস্টোন প্রকল্প")}</p>
              <h1 className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-ink-900">{tx(`Opens at ${UNLOCK}% progress`, `${num(UNLOCK)}% অগ্রগতিতে খুলবে`)}</h1>
              <p className="mt-2 max-w-sm text-[14.5px] text-ink-600">{tx("Finish a few more lessons. Then you'll turn what you learnt into your first offer.", "আরও কয়েকটি পাঠ শেষ করুন। তারপর শেখা বিষয় দিয়ে প্রথম অফার বানাবেন।")}</p>
              <div className="mt-6 w-full max-w-xs"><div className="h-2 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full bg-brand-600 transition-[width] duration-700" style={{ width: `${Math.min(100, (pct / UNLOCK) * 100)}%` }} /></div><p className="mt-2 text-[12.5px] text-ink-500 tabular">{tx(`${pct}% of ${UNLOCK}%`, `${num(UNLOCK)}%-এর মধ্যে ${num(pct)}%`)}</p></div>
              <p className="mt-6 text-[11.5px] text-ink-400">{tx("The 60% threshold is a prototype working assumption.", "৬০% সীমাটি প্রোটোটাইপের কার্যকর অনুমান।")}</p>
            </section>
          );
        return <SubmissionForm courseId={c.id} lessonId="capstone" kind="capstone" title={tx(`Capstone: ${c.title.en}`, `ক্যাপস্টোন: ${c.title.bn}`)} brief={tx("Turn what you learnt into your first offer: who it is for, what you deliver, the price, and how you will find the first three buyers. An approved capstone can become a Business Studio offer.", "যা শিখেছেন তা দিয়ে প্রথম অফার তৈরি করুন: কার জন্য, কী দেবেন, দাম কত, আর প্রথম তিনজন ক্রেতা কীভাবে পাবেন। অনুমোদিত ক্যাপস্টোন বিজনেস স্টুডিও অফার হতে পারে।")} />;
      }}
    </CourseFrame>
  );
}
