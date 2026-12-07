"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Paperclip, Send, X } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { FileDrop } from "@/components/shared/file-drop";
import { toast } from "@/components/ui/toast";
import { submitWork, lessonsOf } from "@/services/academy";
import { lessonHref } from "@/components/academy/course-frame";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Simple line drawing: a page with a pencil. Decorative. */
function TaskArt({ done }: { done: boolean }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 96 96" className="h-20 w-20 shrink-0" aria-hidden>
      <rect x="18" y="12" width="52" height="68" rx="10" fill="#eaf2ee" stroke="#0f5c4d" strokeOpacity=".25" />
      {[30, 42, 54].map((y, i) => (
        <motion.line key={y} x1="28" x2={i === 2 ? 48 : 60} y1={y} y2={y} stroke="#0f5c4d" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2 + i * 0.15, duration: 0.5, ease: EASE }} />
      ))}
      {done ? (
        <motion.g initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5, type: "spring", stiffness: 300, damping: 16 }} style={{ transformOrigin: "70px 70px" }}>
          <circle cx="70" cy="70" r="15" fill="#c8f169" />
          <path d="M63 70l5 5 9-10" fill="none" stroke="#10302a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
      ) : (
        <motion.g initial={reduce ? false : { x: -6, y: 6, opacity: 0 }} animate={{ x: 0, y: 0, opacity: 1 }} transition={{ delay: 0.5, duration: 0.6, ease: EASE }}>
          <path d="M62 78l4-14 18-18 10 10-18 18z" fill="#f0b549" stroke="#10302a" strokeOpacity=".4" />
          <path d="M62 78l4-14 10 10z" fill="#10302a" fillOpacity=".15" />
        </motion.g>
      )}
    </svg>
  );
}

/** Shared submission page for assignments (L-04) and the capstone (L-05). Kept deliberately simple. */
export function SubmissionForm({ courseId, lessonId, kind, brief, title }: { courseId: string; lessonId: string; kind: "assignment" | "capstone"; brief: string; title: string }) {
  const { tx, L, date, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [text, setText] = useState("");
  const [file, setFile] = useState<string | undefined>();
  const [attach, setAttach] = useState(false);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const mine = st.submissions.filter((s) => s.userId === user?.id && s.courseId === courseId && s.lessonId === lessonId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const latest = mine[0];
  const returned = latest?.status === "returned";
  const canSubmit = !latest || returned;
  const course = st.courses.find((c) => c.id === courseId);
  const all = course ? lessonsOf(course) : [];
  const next = all[all.findIndex((l) => l.id === lessonId) + 1];
  const cap = kind === "capstone";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (text.trim().length < 20) { setErr(true); document.getElementById("sub-text")?.focus(); return; }
    if (!user) return;
    setBusy(true);
    await submitWork(user.id, courseId, lessonId, kind, { text: text.trim(), fileName: file });
    setBusy(false);
    setText(""); setFile(undefined); setAttach(false);
    toast.success(tx("Sent to your trainer", "প্রশিক্ষকের কাছে পাঠানো হয়েছে"));
  }

  const stage = !latest ? 0 : latest.status === "submitted" ? 1 : 2;
  const steps = [tx("Write", "লিখুন"), tx("With trainer", "প্রশিক্ষকের কাছে"), returned ? tx("Needs changes", "পরিবর্তন দরকার") : tx("Marked", "মূল্যায়িত")];
  const looks = cap
    ? [tx("A clear customer and offer", "স্পষ্ট গ্রাহক ও অফার"), tx("A price that covers your cost", "খরচ মেটানো দাম"), tx("A realistic plan for the first sale", "প্রথম বিক্রির বাস্তব পরিকল্পনা")]
    : [tx("It's about your own business", "আপনার নিজের ব্যবসা নিয়ে"), tx("It includes what a real customer said", "সত্যিকারের গ্রাহক কী বলেছেন তা আছে"), tx("It ends with one next step", "একটি পরের পদক্ষেপ দিয়ে শেষ")];

  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="rounded-[24px] border border-black/[0.05] bg-surface p-6 shadow-[0_1px_2px_rgba(16,48,42,0.04),0_16px_36px_-20px_rgba(16,48,42,0.18)] sm:p-8">
      {/* task */}
      <div className="flex items-start gap-5">
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-medium text-brand-700">{cap ? tx("Capstone project", "ক্যাপস্টোন প্রকল্প") : tx("Assignment", "অ্যাসাইনমেন্ট")}</p>
          <h1 className="mt-1 text-[22px] leading-snug font-semibold tracking-[-0.02em] text-ink-900 sm:text-[24px]">{title}</h1>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-600">{brief}</p>
        </div>
        <span className="hidden sm:block"><TaskArt done={stage === 2 && !returned} /></span>
      </div>

      {/* one small step indicator */}
      <ol className="mt-6 flex flex-wrap items-center gap-1.5 text-[12px] sm:gap-2 sm:text-[12.5px]">
        {steps.map((s, i) => {
          const on = i <= stage;
          return (
            <li key={i} className="flex items-center gap-2">
              {i > 0 && <span className={cn("h-px w-3 sm:w-10", on ? "bg-brand-600" : "bg-ink-200")} />}
              <span className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold", i < stage || (i === 2 && stage === 2 && !returned) ? "bg-brand-600 text-white" : i === stage ? (returned ? "bg-gold-400 text-night-900" : "bg-lime-300 text-night-900") : "bg-ink-100 text-ink-400")}>{i < stage || (i === 2 && stage === 2 && !returned) ? <Check className="h-3 w-3" /> : num(i + 1)}</span>
              <span className={cn("whitespace-nowrap", on ? "font-medium text-ink-800" : "text-ink-400")}>{s}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 border-t border-line pt-6">
        {/* latest answer */}
        {latest && (
          <div className="mb-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[13px] text-ink-500">{tx(`Your answer · ${date(latest.submittedAt, "short")}`, `আপনার উত্তর · ${date(latest.submittedAt, "short")}`)}</p>
              {latest.score !== undefined && <p className="text-[15px] font-semibold text-ink-900 tabular">{num(latest.score)}<span className="text-ink-400">/{num(100)}</span></p>}
            </div>
            {latest.text && <p className="mt-2 text-[15px] leading-relaxed break-words text-ink-800">{latest.text}</p>}
            {latest.fileName && <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-ink-500"><Paperclip className="h-3.5 w-3.5" />{latest.fileName}</p>}
            {latest.feedback && <p className="mt-4 rounded-2xl bg-[#eef6f1] px-4 py-3 text-[14px] leading-relaxed text-ink-700"><span className="font-semibold text-brand-800">{tx("Trainer: ", "প্রশিক্ষক: ")}</span>{latest.feedback}</p>}
            {latest.status === "submitted" && <p className="mt-3 text-[13px] text-ink-500">{tx("Your trainer will mark this soon. You'll get a notification.", "প্রশিক্ষক শিগগির মূল্যায়ন করবেন। নোটিফিকেশন পাবেন।")}</p>}
            {mine.length > 1 && <p className="mt-2 text-[12px] text-ink-400">{tx(`${mine.length} attempts in total`, `মোট ${num(mine.length)}টি চেষ্টা`)}</p>}
          </div>
        )}

        {/* form */}
        {canSubmit && (
          <form onSubmit={submit} noValidate>
            <label htmlFor="sub-text" className="text-[14px] font-medium text-ink-900">{returned ? tx("Your updated answer", "আপনার হালনাগাদ উত্তর") : tx("Your answer", "আপনার উত্তর")}</label>
            <Textarea id="sub-text" rows={6} className="mt-2 text-[15px]" value={text} aria-invalid={err} onChange={(e) => { setText(e.target.value); setErr(false); }} placeholder={tx("Write in your own words…", "নিজের ভাষায় লিখুন…")} />
            <p className={cn("mt-1.5 text-[12.5px]", err ? "text-danger-600" : "text-ink-400")}>{err ? tx("Please write a little more (at least 20 characters).", "আরেকটু লিখুন (অন্তত ২০ অক্ষর)।") : tx(`${text.trim().length} characters`, `${num(text.trim().length)} অক্ষর`)}</p>

            <div className="mt-3">
              {file ? (
                <span className="inline-flex items-center gap-2 rounded-full bg-ink-50 py-1 pr-1.5 pl-3 text-[13px] text-ink-700"><Paperclip className="h-3.5 w-3.5" />{file}<button type="button" onClick={() => setFile(undefined)} className="rounded-full p-0.5 hover:bg-ink-200" aria-label={tx("Remove file", "ফাইল সরান")}><X className="h-3.5 w-3.5" /></button></span>
              ) : attach ? (
                <FileDrop compact onDone={(f) => { setFile(f.name); setAttach(false); }} />
              ) : (
                <button type="button" onClick={() => setAttach(true)} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-700 hover:underline"><Paperclip className="h-3.5 w-3.5" />{tx("Add a file (optional)", "ফাইল যোগ করুন (ঐচ্ছিক)")}</button>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => setMore(!more)} className="text-[13px] text-ink-500 hover:text-ink-800">{tx("What does the trainer look for?", "প্রশিক্ষক কী দেখেন?")}</button>
              <Button type="submit" size="lg" loading={busy}><Send className="h-4 w-4" />{returned ? tx("Resubmit", "আবার জমা দিন") : tx("Submit", "জমা দিন")}</Button>
            </div>
          </form>
        )}
        {!canSubmit && <button type="button" onClick={() => setMore(!more)} className="text-[13px] text-ink-500 hover:text-ink-800">{tx("What does the trainer look for?", "প্রশিক্ষক কী দেখেন?")}</button>}

        <AnimatePresence initial={false}>
          {more && (
            <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
              <li className="h-3" />
              {looks.map((x) => <li key={x} className="flex items-center gap-2 py-1 text-[13.5px] text-ink-700"><Check className="h-4 w-4 text-brand-600" />{x}</li>)}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      {course && !canSubmit && (next || !cap) && (
        <div className="mt-6 flex justify-end">
          <Link href={next ? lessonHref(course, next) : `/app/learn/${courseId}/capstone`}><Button size="lg">{next ? tx("Next lesson", "পরের পাঠ") : tx("Go to capstone", "ক্যাপস্টোনে যান")}<ArrowRight className="h-4 w-4" /></Button></Link>
        </div>
      )}
      {course && canSubmit && next && <p className="mt-5 text-right text-[12.5px] text-ink-400">{tx("Up next: ", "এরপর: ")}<Link href={lessonHref(course, next)} className="text-ink-600 hover:underline">{L(next.title)}</Link></p>}
    </motion.section>
  );
}
