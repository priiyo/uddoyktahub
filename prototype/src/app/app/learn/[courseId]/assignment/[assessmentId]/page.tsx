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
        return <SubmissionForm courseId={c.id} lessonId={assessmentId} kind="assignment" title={l ? L(l.title) : tx("Assignment", "অ্যাসাইনমেন্ট")} brief={tx("Try this module on your own business idea and talk to one real customer. Write what you learnt and what you'll change.", "মডিউলটি নিজের ব্যবসার ধারণায় প্রয়োগ করুন এবং একজন সত্যিকারের গ্রাহকের সঙ্গে কথা বলুন। কী শিখলেন আর কী বদলাবেন লিখুন।")} />;
      }}
    </CourseFrame>
  );
}
