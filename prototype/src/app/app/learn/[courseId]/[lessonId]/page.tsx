"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, CalendarClock, CheckCircle2, Pause, Play, Sparkles, StickyNote, Video } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { CourseFrame, KIND_ICON, lessonHref } from "@/components/academy/course-frame";
import { Celebrate } from "@/components/academy/celebrate";
import { AiTutor } from "@/components/academy/ai-tutor";
import { Cover } from "@/components/shared/cards";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { completeLesson, lessonsOf } from "@/services/academy";
import type { Course, Lesson } from "@/data/types";

function FakeVideo({ c, l, onEnd }: { c: Course; l: Lesson; onEnd: () => void }) {
  const { tx, num } = useI18n();
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const dur = Math.max(20, Math.min(l.minutes * 4, 60)); // compressed demo duration in seconds
  const ref = useRef<number | null>(null);
  useEffect(() => {
    if (!playing) return;
    ref.current = window.setInterval(() => setT((x) => Math.min(dur, x + 1)), 250);
    return () => { if (ref.current) window.clearInterval(ref.current); };
  }, [playing, dur]);
  useEffect(() => { if (t >= dur && playing) { setPlaying(false); onEnd(); } }, [t, dur, playing, onEnd]);
  const pct = (t / dur) * 100;
  const mm = (s: number) => `${Math.floor((s * l.minutes * 60) / dur / 60)}:${String(Math.floor(((s * l.minutes * 60) / dur) % 60)).padStart(2, "0")}`;
  return (
    <div className="overflow-hidden rounded-[20px] bg-night-900">
      <Cover hue={c.hue} seed={l.id.length} photoId={c.id} width={1000} className="relative aspect-video w-full">
        <div className="absolute inset-0 bg-ink-900/35" />
        <motion.button whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.95 }} onClick={() => setPlaying(!playing)} aria-label={playing ? tx("Pause", "বিরতি") : tx("Play", "চালান")} className="absolute top-1/2 left-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink-900 shadow-raised">
          {playing ? <Pause className="h-6 w-6" /> : <Play className="ml-1 h-6 w-6" />}
        </motion.button>
        <span className="absolute top-3 left-3 rounded-full bg-night-900/80 px-2.5 py-1 text-[10.5px] font-bold text-lime-300">DEMO {tx("video placeholder", "ভিডিও প্লেসহোল্ডার")}</span>
      </Cover>
      <div className="flex items-center gap-3 px-4 py-2.5 text-[12px] text-white/80">
        <span className="tabular">{mm(t)}</span>
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={tx("Playback", "প্লেব্যাক")}>
          <motion.div className="absolute inset-y-0 left-0 rounded-full bg-lime-300" animate={{ width: `${pct}%` }} transition={{ duration: 0.25, ease: "linear" }} />
        </div>
        <span className="tabular">{mm(dur)}</span>
        <button onClick={() => { setT(dur - 1); setPlaying(true); }} className="rounded px-1.5 py-0.5 text-[11px] text-white/60 hover:bg-white/10 hover:text-white">{tx("Skip to end", "শেষে যান")}</button>
      </div>
    </div>
  );
}

function Notes({ id }: { id: string }) {
  const { tx } = useI18n();
  const key = `uh-notes-${id}`;
  const [v, setV] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => { setV(localStorage.getItem(key) ?? ""); }, [key]);
  useEffect(() => {
    const h = window.setTimeout(() => { if (v !== (localStorage.getItem(key) ?? "")) { localStorage.setItem(key, v); setSaved(true); window.setTimeout(() => setSaved(false), 1200); } }, 600);
    return () => window.clearTimeout(h);
  }, [v, key]);
  return (
    <Card className="rounded-[20px] p-4">
      <div className="mb-2 flex items-center gap-2"><StickyNote className="h-4 w-4 text-gold-500" /><p className="text-[13.5px] font-semibold text-ink-900">{tx("My notes", "আমার নোট")}</p><AnimatePresence>{saved && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="ml-auto text-[11.5px] text-success-600">{tx("Saved", "সংরক্ষিত")}</motion.span>}</AnimatePresence></div>
      <Textarea rows={4} value={v} onChange={(e) => setV(e.target.value)} placeholder={tx("Notes save automatically on this device.", "নোট এই ডিভাইসে স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়।")} aria-label={tx("Lesson notes", "পাঠের নোট")} />
    </Card>
  );
}

/** L-02 Lesson player (FR-LMS-006/008/009, SIM-14 assistant). */
export default function LessonPlayer() {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>();
  const { tx, L, num } = useI18n();
  const { user } = useSession();
  const router = useRouter();
  const [party, setParty] = useState<string | null>(null);
  const [tutor, setTutor] = useState(false);
  const course = useApp((s) => s.courses.find((x) => x.id === courseId));
  const target = course ? lessonsOf(course).find((x) => x.id === lessonId) : undefined;
  useEffect(() => {
    if (course && target && (target.kind === "quiz" || target.kind === "assignment")) router.replace(lessonHref(course, target));
  }, [course, target, router]);
  return (
    <CourseFrame courseId={courseId} active={lessonId}>
      {({ c, e }) => {
        const all = lessonsOf(c);
        const idx = all.findIndex((l) => l.id === lessonId);
        const l = all[idx];
        if (!l) return <Card className="p-8 text-center text-ink-500">{tx("Lesson not found.", "পাঠ পাওয়া যায়নি।")}</Card>;
        const prev = all[idx - 1];
        const next = all[idx + 1];
        const mod = c.modules.find((m) => m.lessons.some((x) => x.id === l.id))!;
        const done = !!e?.completedLessons.includes(l.id);
        const Icon = KIND_ICON[l.kind];
        const markDone = () => {
          if (!user || !e || done) return;
          const r = completeLesson(user.id, c.id, l.id, l.minutes);
          setParty(r.finished ? tx("Course complete! Certificate issued 🎓", "কোর্স সম্পন্ন! সনদ দেওয়া হয়েছে 🎓") : tx(`Lesson complete · ${r.pct}%`, `পাঠ সম্পন্ন · ${num(r.pct)}%`));
          window.setTimeout(() => setParty(null), 1600);
          if (r.finished) toast.success(tx("Certificate issued", "সনদ দেওয়া হয়েছে"), tx("Find it under Certificates.", "সনদ পাতায় পাবেন।"));
        };
        return (
          <motion.div key={l.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="space-y-5">
            <Celebrate show={!!party} label={party ?? ""} />
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[12px] font-medium text-ink-500">{L(mod.title)} · {tx(`Lesson ${idx + 1} of ${all.length}`, `পাঠ ${num(idx + 1)} / ${num(all.length)}`)}</p>
                <h1 className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-ink-900">{L(l.title)}</h1>
                <div className="mt-2 flex flex-wrap gap-2"><Badge tone="neutral"><Icon className="mr-1 inline h-3 w-3" />{{ video: tx("Video", "ভিডিও"), reading: tx("Reading", "পাঠ্য"), live: tx("Live session", "লাইভ সেশন"), quiz: tx("Quiz", "কুইজ"), assignment: tx("Assignment", "অ্যাসাইনমেন্ট") }[l.kind]}</Badge><Badge tone="neutral">{tx(`${l.minutes} min`, `${num(l.minutes)} মিনিট`)}</Badge>{done && <Badge tone="success" dot>{tx("Completed", "সম্পন্ন")}</Badge>}</div>
              </div>
              <Button variant="secondary" className="rounded-full" onClick={() => setTutor(true)}><Sparkles className="h-4 w-4 text-[#6b4ab0]" />{tx("Ask the assistant", "সহকারীকে জিজ্ঞেস করুন")}</Button>
            </div>

            {/* one segment per lesson: done, current, still to come */}
            <div className="flex gap-1" aria-hidden>
              {all.map((x, k) => (
                <motion.span key={x.id} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: k * 0.03, duration: 0.3 }} className={`h-1.5 flex-1 origin-left rounded-full ${x.id === l.id ? "bg-night-900" : e?.completedLessons.includes(x.id) ? "bg-mint-400" : "bg-ink-100"}`} />
              ))}
            </div>

            {!e && (
              <SimNotice tone="info">{tx("You're previewing this lesson. Enrol to track progress and earn the certificate.", "আপনি পাঠটির প্রিভিউ দেখছেন। অগ্রগতি ও সনদের জন্য ভর্তি হন।")} <Link className="font-semibold underline" href={`/programmes/${c.slug}`}>{tx("Go to course page", "কোর্স পাতায় যান")}</Link></SimNotice>
            )}

            {l.kind === "video" && <FakeVideo c={c} l={l} onEnd={markDone} />}
            {l.kind === "live" && (
              <Card className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-danger-50 text-danger-600"><Video className="h-5 w-5" /></span>
                <div className="flex-1"><p className="font-semibold text-ink-900">{tx("Live class with your trainer", "প্রশিক্ষকের সঙ্গে লাইভ ক্লাস")}</p><p className="flex items-center gap-1 text-[13px] text-ink-500"><CalendarClock className="h-3.5 w-3.5" />{tx("Thursdays 7:00 PM (Asia/Dhaka) · attendance is recorded by the trainer", "বৃহস্পতিবার সন্ধ্যা ৭টা · উপস্থিতি প্রশিক্ষক রেকর্ড করেন")}</p></div>
                <Button variant="secondary" onClick={() => toast.info(tx("Meeting link opened", "মিটিং লিংক খোলা হয়েছে"), tx("No real video call starts in this prototype.", "এই প্রোটোটাইপে আসল ভিডিও কল শুরু হয় না।"), true)}>{tx("Join (DEMO)", "যোগ দিন (DEMO)")}</Button>
              </Card>
            )}
            {(l.kind === "quiz" || l.kind === "assignment") && (
              <Card className="p-5"><p className="text-ink-700">{tx("This is an assessed lesson.", "এটি মূল্যায়িত পাঠ।")}</p><Link href={lessonHref(c, l)}><Button className="mt-3">{tx("Open", "খুলুন")} <ArrowRight className="h-4 w-4" /></Button></Link></Card>
            )}

            <Card className="rounded-[20px] p-5 sm:p-7">
              <article className="prose-uh max-w-none space-y-3 text-[14.5px] leading-[1.75] text-ink-700">
                {l.body ? <p>{L(l.body)}</p> : (
                  <>
                    <p>{tx(`In this lesson we look at "${l.title.en}" through the eyes of a small Bangladeshi business. You'll see a worked example, a common mistake, and one exercise to do before the next lesson.`, `এই পাঠে আমরা একটি ছোট বাংলাদেশি ব্যবসার দৃষ্টিতে "${l.title.bn}" দেখব। একটি উদাহরণ, একটি সাধারণ ভুল এবং পরবর্তী পাঠের আগে করার মতো একটি অনুশীলন থাকবে।`)}</p>
                    <div className="rounded-md border-l-4 border-gold-400 bg-gold-50/60 px-4 py-3 text-[13.5px]"><strong>{tx("Worked example:", "উদাহরণ:")}</strong> {tx("Rahima's home-catering service in Tangail started with three office lunch customers before printing a single menu card.", "টাঙ্গাইলে রহিমার হোম-ক্যাটারিং সেবা একটিও মেনু কার্ড ছাপানোর আগে তিনজন অফিস-লাঞ্চ গ্রাহক দিয়ে শুরু হয়েছিল।")}</div>
                    <p>{tx("Exercise: write down one assumption about your customers and how you will test it within 7 days. Save it in your notes below; your trainer may ask about it in the live class.", "অনুশীলন: গ্রাহক সম্পর্কে একটি অনুমান লিখুন এবং ৭ দিনের মধ্যে কীভাবে যাচাই করবেন তা লিখুন। নিচের নোটে সংরক্ষণ করুন; লাইভ ক্লাসে প্রশিক্ষক জিজ্ঞেস করতে পারেন।")}</p>
                  </>
                )}
                <p className="text-[11.5px] text-ink-400">{tx("Sample lesson content written for the prototype.", "প্রোটোটাইপের জন্য লেখা নমুনা পাঠ।")}</p>
              </article>
            </Card>

            <Notes id={`${user?.id}-${l.id}`} />

            <div className="sticky bottom-3 z-10 flex items-center justify-between gap-2 rounded-2xl border border-black/[0.06] bg-surface/95 p-2.5 shadow-[0_18px_40px_-20px_rgba(16,48,42,0.45)] backdrop-blur">
              <Button variant="ghost" disabled={!prev} onClick={() => prev && router.push(lessonHref(c, prev))}><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">{tx("Previous", "আগের")}</span></Button>
              {e && l.kind !== "quiz" && l.kind !== "assignment" && (
                done ? <span className="flex items-center gap-1.5 text-[13px] font-medium text-success-600"><CheckCircle2 className="h-4 w-4" />{tx("Done", "সম্পন্ন")}</span>
                : <Button variant="gold" onClick={markDone}><CheckCircle2 className="h-4 w-4" />{tx("Mark complete", "সম্পন্ন চিহ্নিত করুন")}</Button>
              )}
              {next ? <Button onClick={() => router.push(lessonHref(c, next))}>{tx("Next", "পরের")}<ArrowRight className="h-4 w-4" /></Button> : <Link href={`/app/learn/${c.id}/capstone`}><Button>{tx("Capstone", "ক্যাপস্টোন")}<ArrowRight className="h-4 w-4" /></Button></Link>}
            </div>
            <Sheet open={tutor} onOpenChange={setTutor} side="right" title={tx("Learning assistant", "শেখার সহকারী")} widthClass="w-[380px]"><div className="h-screen"><AiTutor context={`${c.id}/${l.id}`} /></div></Sheet>
          </motion.div>
        );
      }}
    </CourseFrame>
  );
}
