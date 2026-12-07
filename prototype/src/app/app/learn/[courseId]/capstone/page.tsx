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
            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-[20px] bg-night-900 p-6 text-white sm:p-8">
                <div className="spot-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
                <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold-400/15"><Lock className="h-6 w-6 text-gold-300" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] text-white/55">{tx("Capstone project", "ক্যাপস্টোন প্রকল্প")} · {tx("threshold is a prototype working assumption", "সীমাটি প্রোটোটাইপের কার্যকর অনুমান")}</p>
                    <p className="mt-1 text-[20px] font-semibold sm:text-[22px]">{tx(`Unlocks at ${UNLOCK}% progress`, `${num(UNLOCK)}% অগ্রগতিতে খুলবে`)}</p>
                    <div className="relative mt-4 h-2.5 rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-lime-300 transition-[width] duration-700" style={{ width: `${Math.min(100, (pct / UNLOCK) * 100)}%` }} />
                    </div>
                    <p className="mt-1.5 text-[12px] text-white/60 tabular">{tx(`${pct}% done · ${Math.max(0, UNLOCK - pct)}% to go`, `${num(pct)}% সম্পন্ন · আর ${num(Math.max(0, UNLOCK - pct))}%`)}</p>
                  </div>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {[[tx("Who it's for", "কার জন্য"), tx("One clear customer", "একজন স্পষ্ট গ্রাহক")], [tx("What and price", "কী ও দাম"), tx("Exact offer and a price", "নির্দিষ্ট অফার ও দাম")], [tx("First 3 buyers", "প্রথম ৩ ক্রেতা"), tx("How you'll reach them", "কীভাবে পৌঁছাবেন")]].map(([h, b], i) => (
                  <div key={i} className="rounded-[20px] border border-black/[0.05] bg-surface p-4 shadow-[0_1px_2px_rgba(16,48,42,0.04),0_12px_28px_-16px_rgba(16,48,42,0.14)]"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold-50 text-[13px] font-bold text-gold-700">{num(i + 1)}</span><p className="mt-2 text-[14px] font-semibold text-ink-900">{h}</p><p className="text-[12.5px] text-ink-500">{b}</p></div>
                ))}
              </div>
              <p className="text-[12.5px] text-ink-500">{tx("What you will submit. An approved capstone can become your first Business Studio offer.", "যা জমা দেবেন। অনুমোদিত ক্যাপস্টোন আপনার প্রথম বিজনেস স্টুডিও অফার হতে পারে।")}</p>
            </div>
          );
        return <SubmissionForm courseId={c.id} lessonId="capstone" kind="capstone" title={tx(`Capstone: ${c.title.en}`, `ক্যাপস্টোন: ${c.title.bn}`)} brief={tx("Turn what you learnt into a real first offer: who it is for, what exactly you deliver, the price and how you'll get the first three buyers. Your trainer reviews it; an approved capstone can be turned into a Business Studio offer.", "যা শিখেছেন তা দিয়ে প্রথম অফার তৈরি করুন: কার জন্য, ঠিক কী দেবেন, দাম কত এবং প্রথম তিনজন ক্রেতা কীভাবে পাবেন। প্রশিক্ষক পর্যালোচনা করবেন; অনুমোদিত ক্যাপস্টোন থেকে বিজনেস স্টুডিও অফার তৈরি করা যায়।")} />;
      }}
    </CourseFrame>
  );
}
