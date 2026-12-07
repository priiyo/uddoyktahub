"use client";
import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, ClipboardCheck, FileText, Lightbulb, MessageCircle, Paperclip, PenLine, RotateCcw, Send, Target, Trophy, UserRound } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/form";
import { FileDrop } from "@/components/shared/file-drop";
import { StatusBadge } from "@/components/shared/status";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { submitWork, lessonsOf } from "@/services/academy";
import { lessonHref } from "@/components/academy/course-frame";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const CARD = "rounded-[20px] border border-black/[0.05] bg-surface shadow-[0_1px_2px_rgba(16,48,42,0.04),0_12px_28px_-16px_rgba(16,48,42,0.14)]";

/** Shared submission page for assignments (L-04) and the capstone (L-05). */
export function SubmissionForm({ courseId, lessonId, kind, brief, title }: { courseId: string; lessonId: string; kind: "assignment" | "capstone"; brief: string; title: string }) {
  const { tx, L, dateTime, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  const [text, setText] = useState("");
  const [file, setFile] = useState<string | undefined>();
  const [err, setErr] = useState<string | false>(false);
  const [busy, setBusy] = useState(false);
  const mine = st.submissions.filter((s) => s.userId === user?.id && s.courseId === courseId && s.lessonId === lessonId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const latest = mine[0];
  const canSubmit = !latest || latest.status === "returned";
  const course = st.courses.find((c) => c.id === courseId);
  const all = course ? lessonsOf(course) : [];
  const idx = all.findIndex((l) => l.id === lessonId);
  const next = idx >= 0 ? all[idx + 1] : undefined;
  const cap = kind === "capstone";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (text.trim().length < 20) return setErr(tx("Write at least 20 characters describing your work.", "আপনার কাজ বর্ণনা করে অন্তত ২০ অক্ষর লিখুন।"));
    if (!user) return;
    setErr(false);
    setBusy(true);
    await submitWork(user.id, courseId, lessonId, kind, { text: text.trim(), fileName: file });
    setBusy(false);
    setText(""); setFile(undefined);
    toast.success(tx("Submitted for marking", "মূল্যায়নের জন্য জমা হয়েছে"), tx("Your trainer has been notified.", "প্রশিক্ষককে জানানো হয়েছে।"));
  }

  // tracker: Write -> Submitted -> Being marked -> Graded / Returned
  const stage = !latest ? 0 : latest.status === "submitted" ? 2 : 3;
  const returned = latest?.status === "returned";
  const track = [
    { l: tx("Write", "লিখুন"), icon: PenLine },
    { l: tx("Submitted", "জমা হয়েছে"), icon: Send },
    { l: tx("Being marked", "মূল্যায়ন চলছে"), icon: ClipboardCheck },
    { l: returned ? tx("Returned", "ফেরত") : tx("Graded", "মূল্যায়িত"), icon: returned ? RotateCcw : Check },
  ];

  const todo = cap
    ? [
        { icon: UserRound, t: tx("Who the offer is for", "অফারটি কার জন্য") },
        { icon: Target, t: tx("Exactly what you deliver, and the price", "ঠিক কী দেবেন, আর দাম") },
        { icon: MessageCircle, t: tx("How you'll get your first three customers", "প্রথম তিনজন গ্রাহক কীভাবে পাবেন") },
        { icon: Paperclip, t: tx("Attach a photo, price sheet or plan (optional)", "ছবি, দামের শিট বা পরিকল্পনা যুক্ত করুন (ঐচ্ছিক)") },
      ]
    : [
        { icon: Target, t: tx("Apply this module to your own business idea", "মডিউলটি নিজের ব্যবসার ধারণায় প্রয়োগ করুন") },
        { icon: MessageCircle, t: tx("Talk to one real customer", "একজন সত্যিকারের গ্রাহকের সঙ্গে কথা বলুন") },
        { icon: PenLine, t: tx("Write what you learnt and what you'll change", "কী শিখলেন আর কী বদলাবেন লিখুন") },
        { icon: Paperclip, t: tx("Attach a photo, sheet or document (optional)", "ছবি, শিট বা ডকুমেন্ট যুক্ত করুন (ঐচ্ছিক)") },
      ];
  const rubric = cap
    ? [[tx("Clear customer and offer", "স্পষ্ট গ্রাহক ও অফার"), 40], [tx("Price that covers cost", "খরচ মেটানো দাম"), 30], [tx("Realistic first-sale plan", "বাস্তব প্রথম বিক্রির পরিকল্পনা"), 30]] as const
    : [[tx("Specific to your business", "আপনার ব্যবসার সঙ্গে নির্দিষ্ট"), 40], [tx("Evidence from a real customer", "সত্যিকারের গ্রাহকের প্রমাণ"), 35], [tx("A clear next step", "স্পষ্ট পরের পদক্ষেপ"), 25]] as const;

  return (
    <div className="space-y-4">
      {/* header */}
      <div className="relative overflow-hidden rounded-[20px] bg-night-900 p-5 text-white sm:p-7">
        <div className="spot-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
        <div className="relative flex items-start gap-4">
          <span className={cn("flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl", cap ? "bg-gold-400/15" : "bg-[#b04a1e]/25")}>{cap ? <Trophy className="h-6 w-6 text-gold-300" /> : <PenLine className="h-6 w-6 text-[#ffb08a]" />}</span>
          <div className="min-w-0">
            <p className="text-[12px] text-white/55">{cap ? tx("Capstone project", "ক্যাপস্টোন প্রকল্প") : tx("Assignment", "অ্যাসাইনমেন্ট")} · {tx("marked by your trainer out of 100", "প্রশিক্ষক ১০০-তে মূল্যায়ন করবেন")}</p>
            <h1 className="mt-1 text-[20px] leading-snug font-semibold sm:text-[23px]">{title}</h1>
          </div>
          {latest?.score !== undefined && <span className="relative ml-auto shrink-0 rounded-2xl bg-lime-300 px-3 py-2 text-center text-night-900"><b className="block text-[20px] leading-none tabular">{num(latest.score)}</b><span className="text-[10.5px] font-semibold">/ {num(100)}</span></span>}
        </div>
        {/* tracker */}
        <ol className="relative mt-6 grid grid-cols-4">
          <span className="absolute top-[17px] right-[12.5%] left-[12.5%] h-0.5 bg-white/10" aria-hidden />
          <motion.span className="absolute top-[17px] left-[12.5%] h-0.5 origin-left bg-lime-300" initial={reduce ? false : { width: 0 }} animate={{ width: `${(stage / 3) * 75}%` }} transition={{ duration: 0.9, ease: EASE }} aria-hidden />
          {track.map((s, i) => {
            const isDone = i < stage || (i === 3 && stage === 3 && !returned);
            const now = i === stage && !(i === 3 && !returned);
            return (
              <li key={i} className="relative flex flex-col items-center text-center">
                <motion.span initial={reduce ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15 + i * 0.1, type: "spring", stiffness: 320, damping: 18 }}
                  className={cn("relative flex h-[35px] w-[35px] items-center justify-center rounded-full", isDone ? "bg-mint-400 text-night-900" : now ? (returned ? "bg-gold-400 text-night-900" : "bg-lime-300 text-night-900") : "bg-night-800 text-white/35 ring-1 ring-white/10")}>
                  {now && !reduce && <span className="absolute inset-0 animate-ping rounded-full bg-lime-300/40" />}
                  {isDone ? <Check className="relative h-4 w-4" /> : <s.icon className="relative h-4 w-4" />}
                </motion.span>
                <span className={cn("mt-2 text-[11px] font-medium sm:text-[12px]", isDone || now ? "text-white" : "text-white/40")}>{s.l}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* what to do + rubric */}
      <div className="grid gap-4 md:grid-cols-[1.15fr_1fr]">
        <section className={cn(CARD, "p-5")}>
          <p className="text-[15px] font-semibold text-ink-900">{tx("What to do", "কী করবেন")}</p>
          
          <ul className="mt-3 space-y-2.5">
            {todo.map((x, i) => (
              <motion.li key={i} initial={reduce ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.07, duration: 0.4, ease: EASE }} className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><x.icon className="h-4 w-4" /></span>
                <span className="text-[13.5px] text-ink-800">{x.t}</span>
              </motion.li>
            ))}
          </ul>
          <details className="group mt-4 text-[12.5px] text-ink-500"><summary className="cursor-pointer font-medium text-brand-700 marker:content-none">{tx("Read the full brief", "পুরো নির্দেশনা পড়ুন")} <span className="inline-block transition-transform group-open:rotate-90">›</span></summary><p className="mt-2 leading-relaxed">{brief}</p></details>
        </section>
        <section className={cn(CARD, "p-5")}>
          <div className="flex items-center justify-between"><p className="text-[15px] font-semibold text-ink-900">{tx("What your trainer looks for", "প্রশিক্ষক কী দেখেন")}</p><span className="text-[10.5px] font-semibold text-ink-400">{tx("SAMPLE", "নমুনা")}</span></div>
          <ul className="mt-3 space-y-3">
            {rubric.map(([l, w], i) => (
              <li key={i}>
                <div className="flex justify-between text-[12.5px]"><span className="text-ink-700">{l}</span><b className="font-semibold tabular text-ink-900">{num(w)}</b></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-100"><motion.div initial={reduce ? false : { width: 0 }} animate={{ width: `${w}%` }} transition={{ delay: 0.2 + i * 0.1, duration: 0.8, ease: EASE }} className="h-full rounded-full bg-gold-400" /></div>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-gold-50 px-3 py-2.5 text-[12.5px] text-gold-700"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0" />{tx("Be specific: name the customer, the price and the date you tried it.", "নির্দিষ্ট হোন: গ্রাহক, দাম আর কবে চেষ্টা করেছেন তা লিখুন।")}</p>
        </section>
      </div>

      {/* attempts */}
      {mine.length > 0 && (
        <section className={cn(CARD, "p-5")}>
          <p className="text-[15px] font-semibold text-ink-900">{tx("Your submission", "আপনার জমা")}</p>
          <ul className="mt-3 space-y-3">
            {mine.map((s, k) => (
              <motion.li key={s.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-black/[0.06] p-4">
                <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-night-900 px-2.5 py-0.5 text-[11px] font-semibold text-lime-300">{tx(`Attempt ${mine.length - k}`, `চেষ্টা ${num(mine.length - k)}`)}</span><span className="text-[12px] text-ink-500">{dateTime(s.submittedAt)}</span><span className="ml-auto flex items-center gap-2">{s.score !== undefined && <b className="text-[13px] tabular">{num(s.score)}/{num(100)}</b>}<StatusBadge status={s.status} /></span></div>
                {s.text && <p className="mt-3 border-l-2 border-mint-400 pl-3 text-[13.5px] leading-relaxed break-words text-ink-700">{s.text}</p>}
                {s.fileName && (
                  <div className="mt-3 flex items-center gap-3 rounded-xl bg-ink-50 p-2.5">
                    <span className="flex h-10 w-9 flex-col items-center justify-center rounded-md bg-surface text-[8.5px] font-bold text-brand-700 shadow-xs"><FileText className="h-4 w-4" />{(s.fileName.split(".").pop() ?? "").toUpperCase().slice(0, 4)}</span>
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink-800">{s.fileName}</span>
                  </div>
                )}
                {s.feedback && <p className="mt-3 flex items-start gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-[13px] text-ink-700"><MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /><span><strong>{tx("Trainer feedback:", "প্রশিক্ষকের মতামত:")}</strong> {s.feedback}</span></p>}
              </motion.li>
            ))}
          </ul>
          {!canSubmit && latest.status === "submitted" && <p className="mt-3 flex items-center gap-2 text-[12.5px] text-ink-500"><ClipboardCheck className="h-4 w-4 text-brand-600" />{tx("Your trainer usually marks within a few days. You'll get a notification.", "প্রশিক্ষক সাধারণত কয়েক দিনের মধ্যে মূল্যায়ন করেন। নোটিফিকেশন পাবেন।")}</p>}
        </section>
      )}

      {/* form */}
      {canSubmit && (
        <section className={cn(CARD, "p-5")}>
          <form onSubmit={submit} className="space-y-4" noValidate>
            {returned && <SimNotice tone="info">{tx("Your trainer returned this for changes. Submit an updated version.", "প্রশিক্ষক পরিবর্তনের জন্য ফেরত দিয়েছেন। হালনাগাদ সংস্করণ জমা দিন।")}</SimNotice>}
            <Field label={tx("Describe your work", "আপনার কাজ বর্ণনা করুন")} required error={err} hint={!err && tx(`${text.trim().length} characters · at least 20`, `${num(text.trim().length)} অক্ষর · অন্তত ২০`)} htmlFor="sub-text"><Textarea id="sub-text" rows={6} value={text} onChange={(e) => { setText(e.target.value); setErr(false); }} aria-invalid={!!err} /></Field>
            <Field label={tx("Attachment", "সংযুক্তি")} optional={tx("optional", "ঐচ্ছিক")}>{file ? <div className="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-[13px]"><span className="flex items-center gap-2"><Paperclip className="h-4 w-4 text-ink-400" />{file}</span><button type="button" className="text-danger-600 hover:underline" onClick={() => setFile(undefined)}>{tx("Remove", "সরান")}</button></div> : <FileDrop compact onDone={(f) => setFile(f.name)} />}</Field>
            <div className="flex justify-end"><Button type="submit" loading={busy}><Send className="h-4 w-4" />{tx("Submit", "জমা দিন")}</Button></div>
          </form>
        </section>
      )}

      {/* up next */}
      {course && (next || !cap) && (
        <Link href={next ? lessonHref(course, next) : `/app/learn/${courseId}/capstone`} className="group flex items-center gap-3 rounded-2xl border border-mint-400/40 bg-[#eef8f3] p-3.5 transition-colors hover:bg-[#e4f4ec]">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint-400 text-night-900"><ArrowRight className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1"><span className="block text-[12px] text-ink-500">{tx("Up next", "এরপর")}</span><span className="block truncate text-[14px] font-semibold text-ink-900">{next ? L(next.title) : tx("Capstone project", "ক্যাপস্টোন প্রকল্প")}</span></span>
          <span className="hidden text-[13px] font-semibold text-brand-700 group-hover:underline sm:block">{tx("Continue", "চালিয়ে যান")}</span>
        </Link>
      )}
    </div>
  );
}
