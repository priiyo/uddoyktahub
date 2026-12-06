"use client";
import { useParams } from "next/navigation";
import { useI18n } from "@/i18n";
import { CourseFrame } from "@/components/academy/course-frame";
import { SubmissionForm } from "@/components/academy/submission-form";
import { lessonsOf } from "@/services/academy";

/** L-04 Assignment submission (FR-LMS-010/011). */
export default function AssignmentPage() {
  const { courseId, assessmentId } = useParams<{ courseId: string; assessmentId: string }>();
  const { tx, L } = useI18n();
  return (
    <CourseFrame courseId={courseId} active={assessmentId}>
      {({ c }) => {
        const l = lessonsOf(c).find((x) => x.id === assessmentId);
        return <SubmissionForm courseId={c.id} lessonId={assessmentId} kind="assignment" title={l ? L(l.title) : tx("Assignment", "অ্যাসাইনমেন্ট")} brief={tx("Apply this module to your own business idea. Explain what you did, what you learnt from one real customer conversation, and what you'll change. Attach a photo, sheet or document if useful.", "এই মডিউলটি আপনার নিজের ব্যবসার ধারণায় প্রয়োগ করুন। কী করেছেন, একজন সত্যিকারের গ্রাহকের সঙ্গে কথা বলে কী শিখেছেন এবং কী বদলাবেন তা লিখুন। প্রয়োজনে ছবি, শিট বা ডকুমেন্ট যুক্ত করুন।")} />;
      }}
    </CourseFrame>
  );
}
