"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Award, BookOpen, Check, FileQuestion, PenLine, Trophy } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { lessonsOf } from "@/services/academy";
import { lessonHref } from "@/components/academy/course-frame";
import { cn } from "@/lib/utils";
import type { Course, Enrollment } from "@/data/types";
import { EASE } from "./kit";

export type StepState = "done" | "now" | "next";

/** The five things that make up finishing a course, worked out from the learner's real data. */
export function useCourseSteps(c: Course, e?: Enrollment, userId?: string) {
  const { tx, num } = useI18n();
  const subs = useApp((s) => s.submissions);
  const certs = useApp((s) => s.certificates);
  const all = lessonsOf(c);
  const done = e?.completedLessons ?? [];
  const learn = all.filter((l) => l.kind !== "quiz" && l.kind !== "assignment");
  const quiz = all.filter((l) => l.kind === "quiz");
  const asg = all.filter((l) => l.kind === "assignment");
  const nd = (xs: typeof all) => xs.filter((l) => done.includes(l.id)).length;
  const capSent = subs.some((s) => s.userId === userId && s.courseId === c.id && s.kind === "capstone");
  const cert = certs.find((x) => x.userId === userId && x.courseId === c.id && x.status === "valid");
  const raw = [
    { key: "lessons", icon: BookOpen, label: tx("Lessons", "পাঠ"), detail: `${num(nd(learn))}/${num(learn.length)}`, ok: learn.length > 0 && nd(learn) === learn.length, href: learn.find((l) => !done.includes(l.id)) ?? learn[0] },
    { key: "quiz", icon: FileQuestion, label: tx("Quiz", "কুইজ"), detail: `${num(nd(quiz))}/${num(quiz.length)}`, ok: quiz.length === 0 || nd(quiz) === quiz.length, href: quiz.find((l) => !done.includes(l.id)) ?? quiz[0] },
    { key: "assignment", icon: PenLine, label: tx("Assignments", "অ্যাসাইনমেন্ট"), detail: `${num(nd(asg))}/${num(asg.length)}`, ok: asg.length === 0 || nd(asg) === asg.length, href: asg.find((l) => !done.includes(l.id)) ?? asg[0] },
    { key: "capstone", icon: Trophy, label: tx("Capstone", "ক্যাপস্টোন"), detail: capSent ? tx("Sent", "জমা") : tx("To do", "বাকি"), ok: capSent, path: `/app/learn/${c.id}/capstone` },
    { key: "certificate", icon: Award, label: tx("Certificate", "সনদ"), detail: cert ? tx("Issued", "প্রদত্ত") : tx("Locked", "লক"), ok: !!cert, path: "/app/learn/certificates" },
  ];
  const firstOpen = raw.findIndex((s) => !s.ok);
  return raw.map((s, i) => ({ ...s, state: (s.ok ? "done" : i === firstOpen ? "now" : "next") as StepState, to: s.path ?? (s.href ? lessonHref(c, s.href) : `/app/learn/${c.id}/capstone`) }));
}

/** Compact five-step path; used on course cards and the course header. */
export function CourseSteps({ c, e, userId, dark, compact }: { c: Course; e?: Enrollment; userId?: string; dark?: boolean; compact?: boolean }) {
  const steps = useCourseSteps(c, e, userId);
  const reduce = useReducedMotion();
  const doneN = steps.filter((s) => s.state === "done").length;
  return (
    <div className="relative">
      <div className={cn("absolute right-[10%] left-[10%] h-[2px]", compact ? "top-[13px]" : "top-[17px]", dark ? "bg-white/10" : "bg-ink-100")} aria-hidden>
        <motion.div className={cn("h-full origin-left", dark ? "bg-lime-300" : "bg-mint-400")} initial={{ scaleX: reduce ? Math.min(1, doneN / 4) : 0 }} whileInView={{ scaleX: Math.min(1, doneN / 4) }} viewport={{ once: true }} transition={{ duration: 1.1, ease: EASE }} />
      </div>
      <ol className="relative grid grid-cols-5">
        {steps.map((s, i) => {
          const Icon = s.state === "done" ? Check : s.icon;
          return (
            <li key={s.key} className="flex flex-col items-center text-center">
              <Link href={s.to} className="group flex flex-col items-center" aria-label={`${s.label}: ${s.detail}`}>
                <motion.span initial={reduce ? false : { scale: 0.5, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.1 + i * 0.08, type: "spring", stiffness: 340, damping: 18 }}
                  className={cn("relative flex items-center justify-center rounded-full transition-transform group-hover:scale-110", compact ? "h-7 w-7" : "h-9 w-9",
                    s.state === "done" ? (dark ? "bg-mint-400 text-night-900" : "bg-mint-400 text-night-900") : s.state === "now" ? (dark ? "bg-lime-300 text-night-900" : "bg-night-900 text-lime-300") : dark ? "bg-night-800 text-white/40 ring-1 ring-white/10" : "bg-surface text-ink-300 ring-1 ring-ink-200")}>
                  {s.state === "now" && !reduce && <span className={cn("absolute inset-0 animate-ping rounded-full", dark ? "bg-lime-300/40" : "bg-night-900/20")} />}
                  <Icon className={cn("relative", compact ? "h-3.5 w-3.5" : "h-4 w-4")} />
                </motion.span>
                <span className={cn("mt-1.5 font-medium", compact ? "text-[10.5px]" : "text-[10px] sm:text-[11.5px]", dark ? (s.state === "next" ? "text-white/45" : "text-white/85") : s.state === "next" ? "text-ink-400" : "text-ink-800")}>{s.label}</span>
                {!compact && <span className={cn("text-[10.5px] tabular", dark ? "text-white/45" : "text-ink-400")}>{s.detail}</span>}
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
