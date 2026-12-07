"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CheckCircle2, FileQuestion, RotateCcw, XCircle } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { CourseFrame, lessonHref } from "@/components/academy/course-frame";
import { Celebrate } from "@/components/academy/celebrate";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProgressBar, ProgressRing } from "@/components/ui/progress";
import { SimNotice } from "@/components/ui/demo";
import { QUIZ } from "@/data/seed/academy";
import { completeLesson, lessonsOf, submitWork } from "@/services/academy";
import { cn } from "@/lib/utils";

const PASS = 70; // working assumption: pass mark not stated in SRS

/** L-03 Quiz (FR-LMS-010 assessments). Auto-graded; attempts are kept. */
export default function QuizPage() {
  const { courseId, assessmentId } = useParams<{ courseId: string; assessmentId: string }>();
  const { tx, L, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const qs = QUIZ[assessmentId] ?? QUIZ.default;
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const attempts = st.submissions.filter((s) => s.userId === user?.id && s.lessonId === assessmentId && s.kind === "quiz");
  return (
    <CourseFrame courseId={courseId} active={assessmentId}>
      {({ c, e }) => {
        const l = lessonsOf(c).find((x) => x.id === assessmentId);
        const nextL = lessonsOf(c)[lessonsOf(c).findIndex((x) => x.id === assessmentId) + 1];
        const q = qs[i];
        const sel = answers[i];
        async function finish() {
          const correct = qs.reduce((a, q, k) => a + (answers[k] === q.answer ? 1 : 0), 0);
          const score = Math.round((correct / qs.length) * 100);
          setBusy(true);
          if (user && e) {
            await submitWork(user.id, c.id, assessmentId, "quiz", { score });
            if (score >= PASS) completeLesson(user.id, c.id, assessmentId, l?.minutes ?? 10);
          }
          setBusy(false);
          setResult(score);
        }
        return (
          <div className="space-y-5">
            <Celebrate show={result !== null && result >= PASS} label={tx("Passed! 🎉", "উত্তীর্ণ! 🎉")} />
            <div className="relative overflow-hidden rounded-[20px] bg-night-900 p-5 text-white sm:p-7">
              <div className="spot-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
              <div className="relative flex items-start gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold-400/15"><FileQuestion className="h-6 w-6 text-gold-300" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] text-white/55">{tx("Quiz", "কুইজ")} · {tx(`Pass mark ${PASS}%`, `পাস নম্বর ${num(PASS)}%`)} · {tx(`${attempts.length} previous attempt${attempts.length === 1 ? "" : "s"}`, `আগের চেষ্টা ${num(attempts.length)}টি`)}</p>
                  <h1 className="mt-1 text-[20px] leading-snug font-semibold sm:text-[23px]">{l ? L(l.title) : tx("Quiz", "কুইজ")}</h1>
                </div>
                {attempts.length > 0 && <span className="shrink-0 rounded-2xl bg-white/10 px-3 py-2 text-center"><b className="block text-[18px] leading-none tabular">{num(Math.max(...attempts.map((a) => a.score ?? 0)))}%</b><span className="text-[10.5px] text-white/55">{tx("best", "সেরা")}</span></span>}
              </div>
              <div className="relative mt-5 flex gap-2" aria-hidden>
                {qs.map((qq, k) => {
                  const answered = result !== null || k < i || (k === i && checked);
                  const ok = answered && answers[k] === qq.answer;
                  return <motion.span key={k} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.1 + k * 0.06, duration: 0.35 }} className={cn("h-2 flex-1 origin-left rounded-full transition-colors", answered ? (ok ? "bg-mint-400" : "bg-[#ff8a7a]") : k === i && result === null ? "bg-lime-300" : "bg-white/12")} />;
                })}
              </div>
            </div>
            <SimNotice tone="info">{tx("Pass mark 70% is a working assumption (not stated in the SRS). Sample questions.", "পাস নম্বর ৭০% একটি কার্যকর অনুমান (SRS-এ উল্লেখ নেই)। নমুনা প্রশ্ন।")}</SimNotice>
            {!e && <SimNotice>{tx("Preview mode: enrol to save your score.", "প্রিভিউ: স্কোর সংরক্ষণে ভর্তি হন।")}</SimNotice>}
            <AnimatePresence mode="wait">
              {result === null ? (
                <motion.div key={`q${i}`} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
                  <Card className="p-5 sm:p-6">
                    <div className="mb-4 flex items-center gap-3"><span className="text-[12px] font-semibold text-ink-500 tabular">{num(i + 1)}/{num(qs.length)}</span><ProgressBar value={((i + (checked ? 1 : 0)) / qs.length) * 100} size="sm" className="flex-1" label={tx("Quiz progress", "কুইজের অগ্রগতি")} /></div>
                    <p className="text-[17px] font-semibold text-ink-900">{L(q.q)}</p>
                    <div role="radiogroup" aria-label={L(q.q)} className="mt-4 space-y-2">
                      {q.options.map((o, k) => {
                        const isSel = sel === k;
                        const right = checked && k === q.answer;
                        const wrong = checked && isSel && k !== q.answer;
                        return (
                          <motion.button key={k} role="radio" aria-checked={isSel} disabled={checked} whileTap={{ scale: 0.99 }} onClick={() => { const a = [...answers]; a[i] = k; setAnswers(a); }}
                            animate={wrong ? { x: [0, -6, 6, -3, 0] } : {}} transition={{ duration: 0.35 }}
                            className={cn("flex w-full items-center gap-3 rounded-lg border-2 px-4 py-3 text-left text-[14px] transition-colors", right ? "border-success-600 bg-success-50" : wrong ? "border-danger-600 bg-danger-50" : isSel ? "border-brand-600 bg-brand-50" : "border-line hover:border-line-strong hover:bg-ink-50")}>
                            <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[12px] font-bold", isSel ? "border-brand-600 bg-brand-600 text-white" : "border-line-strong text-ink-500")}>{String.fromCharCode(65 + k)}</span>
                            <span className="flex-1">{L(o)}</span>
                            {right && <CheckCircle2 className="h-5 w-5 text-success-600" />}{wrong && <XCircle className="h-5 w-5 text-danger-600" />}
                          </motion.button>
                        );
                      })}
                    </div>
                    <div className="mt-5 flex justify-end gap-2">
                      {!checked ? <Button disabled={sel === undefined} onClick={() => setChecked(true)}>{tx("Check answer", "উত্তর যাচাই")}</Button>
                        : i < qs.length - 1 ? <Button onClick={() => { setChecked(false); setI(i + 1); }}>{tx("Next question", "পরের প্রশ্ন")}<ArrowRight className="h-4 w-4" /></Button>
                        : <Button variant="gold" loading={busy} onClick={finish}>{tx("See result", "ফলাফল দেখুন")}</Button>}
                    </div>
                  </Card>
                </motion.div>
              ) : (
                <motion.div key="res" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
                  <Card className="flex flex-col items-center p-8 text-center">
                    <ProgressRing value={result} size={120} stroke={10} tone={result >= PASS ? "#16794a" : "#b42318"}><span className="text-[26px] font-semibold text-ink-900 tabular">{num(result)}%</span></ProgressRing>
                    <p className="mt-4 text-[18px] font-semibold text-ink-900">{result >= PASS ? tx("You passed", "আপনি উত্তীর্ণ") : tx("Not quite yet", "এখনও হয়নি")}</p>
                    <p className="mt-1 text-[13.5px] text-ink-500">{result >= PASS ? tx("The lesson is marked complete.", "পাঠটি সম্পন্ন হিসেবে চিহ্নিত।") : tx("Review the lesson and try again. Every attempt is recorded.", "পাঠটি আবার দেখে চেষ্টা করুন। প্রতিটি চেষ্টা সংরক্ষিত হয়।")}</p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      <Button variant="secondary" onClick={() => { setI(0); setAnswers([]); setChecked(false); setResult(null); }}><RotateCcw className="h-4 w-4" />{tx("Retake", "আবার দিন")}</Button>
                      {nextL ? <Link href={lessonHref(c, nextL)}><Button>{tx("Next lesson", "পরের পাঠ")}<ArrowRight className="h-4 w-4" /></Button></Link> : <Link href={`/app/learn/${c.id}/capstone`}><Button>{tx("Capstone", "ক্যাপস্টোন")}</Button></Link>}
                    </div>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      }}
    </CourseFrame>
  );
}
