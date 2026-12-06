"use client";
import { useParams } from "next/navigation";
import { Lock } from "lucide-react";
import { useI18n } from "@/i18n";
import { CourseFrame } from "@/components/academy/course-frame";
import { SubmissionForm } from "@/components/academy/submission-form";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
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
            <Card className="flex flex-col items-center p-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-100 text-ink-500"><Lock className="h-5 w-5" /></span>
              <p className="mt-3 text-[17px] font-semibold text-ink-900">{tx("Capstone unlocks at 60% progress", "৬০% অগ্রগতিতে ক্যাপস্টোন খুলবে")}</p>
              <p className="mt-1 max-w-sm text-[13px] text-ink-500">{tx("Threshold is a prototype working assumption.", "সীমাটি প্রোটোটাইপের কার্যকর অনুমান।")}</p>
              <div className="mt-4 w-64"><ProgressBar value={pct} label={tx("Progress", "অগ্রগতি")} /><p className="mt-1 text-[12px] text-ink-500 tabular">{num(pct)}% / {num(UNLOCK)}%</p></div>
            </Card>
          );
        return <SubmissionForm courseId={c.id} lessonId="capstone" kind="capstone" title={tx(`Capstone: ${c.title.en}`, `ক্যাপস্টোন: ${c.title.bn}`)} brief={tx("Turn what you learnt into a real first offer: who it is for, what exactly you deliver, the price and how you'll get the first three buyers. Your trainer reviews it; an approved capstone can be turned into a Business Studio offer.", "যা শিখেছেন তা দিয়ে প্রথম অফার তৈরি করুন: কার জন্য, ঠিক কী দেবেন, দাম কত এবং প্রথম তিনজন ক্রেতা কীভাবে পাবেন। প্রশিক্ষক পর্যালোচনা করবেন; অনুমোদিত ক্যাপস্টোন থেকে বিজনেস স্টুডিও অফার তৈরি করা যায়।")} />;
      }}
    </CourseFrame>
  );
}
