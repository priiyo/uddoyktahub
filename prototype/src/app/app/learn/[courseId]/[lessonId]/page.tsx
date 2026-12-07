"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, BookOpen, CalendarClock, Check, CheckCircle2, Download, FileQuestion, FileText, Flag, MessageCircleQuestion, Pause, Play, StickyNote, Video } from "lucide-react";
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
import { completeLesson, lessonsOf, learnLessons, nextLearnAfter } from "@/services/academy";
import type { Course, Lesson } from "@/data/types";

const TABS = ["overview", "notes", "quiz", "resources"] as const;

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
  const total = l.video?.seconds ?? l.minutes * 60;
  const mm = (s: number) => `${Math.floor((s * total) / dur / 60)}:${String(Math.floor(((s * total) / dur) % 60)).padStart(2, "0")}`;
  return (
    <div className="overflow-hidden rounded-[20px] bg-night-900">
      <Cover hue={c.hue} seed={l.id.length} photoId={c.id} src={l.video?.thumb ?? c.cover} width={1000} className="relative aspect-video w-full">
        <div className="absolute inset-0 bg-ink-900/35" />
        <motion.button whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.95 }} onClick={() => setPlaying(!playing)} aria-label={playing ? tx("Pause", "বিরতি") : tx("Play", "চালান")} className="absolute top-1/2 left-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink-900 shadow-raised">
          {playing ? <Pause className="h-6 w-6" /> : <Play className="ml-1 h-6 w-6" />}
        </motion.button>
        <span className="absolute top-3 left-3 rounded-full bg-night-900/80 px-2.5 py-1 text-[10.5px] font-bold text-lime-300">DEMO {l.video ? (l.video.fromLive ? tx("class recording (preview only)", "ক্লাস রেকর্ডিং (শুধু প্রিভিউ)") : tx("trainer video (preview only)", "প্রশিক্ষকের ভিডিও (শুধু প্রিভিউ)")) : tx("video placeholder", "ভিডিও প্লেসহোল্ডার")}</span>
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
    <div>
      <div className="mb-2 flex items-center gap-2"><StickyNote className="h-4 w-4 text-gold-500" /><p className="text-[13.5px] font-semibold text-ink-900">{tx("My notes", "আমার নোট")}</p><AnimatePresence>{saved && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="ml-auto text-[11.5px] text-success-600">{tx("Saved", "সংরক্ষিত")}</motion.span>}</AnimatePresence></div>
      <Textarea rows={6} value={v} onChange={(e) => setV(e.target.value)} placeholder={tx("Notes save automatically on this device.", "নোট এই ডিভাইসে স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়।")} aria-label={tx("Lesson notes", "পাঠের নোট")} />
    </div>
  );
}

/** L-02 Lesson player (FR-LMS-006/008/009, SIM-14 assistant). */
export default function LessonPlayer() {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>();
  const { tx, L, num, dateTime } = useI18n();
  const { user } = useSession();
  const router = useRouter();
  const [party, setParty] = useState<string | null>(null);
  const [tutor, setTutor] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]>("overview");
  useEffect(() => setTab("overview"), [lessonId]);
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
        const flow = learnLessons(c);
        const fi = flow.findIndex((x) => x.id === l.id);
        const prev = fi > 0 ? flow[fi - 1] : undefined;
        const next = nextLearnAfter(c, l.id);
        const mod = c.modules.find((m) => m.lessons.some((x) => x.id === l.id))!;
        const done = !!e?.completedLessons.includes(l.id);
        const Icon = KIND_ICON[l.kind];
        const quiz = mod.lessons.find((x) => x.kind === "quiz");
        const markDone = () => {
          if (!user || !e || done) return;
          const r = completeLesson(user.id, c.id, l.id, l.minutes);
          setParty(r.finished ? tx("Course complete! Certificate issued 🎓", "কোর্স সম্পন্ন! সনদ দেওয়া হয়েছে 🎓") : tx(`Lesson complete · ${r.pct}%`, `পাঠ সম্পন্ন · ${num(r.pct)}%`));
          window.setTimeout(() => setParty(null), 1600);
          if (r.finished) toast.success(tx("Certificate issued", "সনদ দেওয়া হয়েছে"), tx("Find it under Certificates.", "সনদ পাতায় পাবেন।"));
        };
        return (
          <motion.div key={l.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="space-y-4">
            <Celebrate show={!!party} label={party ?? ""} />
            {!e && (
              <SimNotice tone="info">{tx("You're previewing this lesson. Enrol to track progress and earn the certificate.", "আপনি পাঠটির প্রিভিউ দেখছেন। অগ্রগতি ও সনদের জন্য ভর্তি হন।")} <Link className="font-semibold underline" href={`/programmes/${c.slug}`}>{tx("Go to course page", "কোর্স পাতায় যান")}</Link></SimNotice>
            )}

            {/* player area */}
            {l.kind === "video" && <FakeVideo c={c} l={l} onEnd={markDone} />}
            {l.kind === "reading" && (
              <div className="relative overflow-hidden rounded-[20px] bg-night-900 p-6 text-white sm:p-8">
                <div className="spot-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
                <div className="relative flex items-center gap-4"><span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10"><BookOpen className="h-6 w-6 text-lime-300" /></span><div><p className="text-[12px] text-white/55">{tx("Reading", "পাঠ্য")} · {tx(`${l.minutes} min`, `${num(l.minutes)} মিনিট`)}</p><p className="text-[18px] font-semibold">{tx("Read the overview below, then mark it complete", "নিচের সারসংক্ষেপ পড়ুন, তারপর সম্পন্ন চিহ্নিত করুন")}</p></div></div>
              </div>
            )}
            {l.kind === "live" && (() => {
              const lv = l.live;
              const isOn = lv?.status === "live";
              const mins = lv ? Math.round((new Date(lv.at).getTime() - Date.now()) / 60000) : 0;
              return (
                <div className="relative flex flex-col items-start gap-4 overflow-hidden rounded-[20px] bg-night-900 p-6 text-white sm:flex-row sm:items-center sm:p-8">
                  <div className="spot-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
                  <span className={`relative flex h-14 w-14 items-center justify-center rounded-2xl ${isOn ? "bg-[#e5484d]" : "bg-[#ff8a7a]/15"}`}><Video className={`h-6 w-6 ${isOn ? "text-white" : "text-[#ff8a7a]"}`} /></span>
                  <div className="relative flex-1">
                    <p className="text-[18px] font-semibold">{isOn ? tx("Live now with your trainer", "প্রশিক্ষকের সঙ্গে এখন লাইভ") : lv?.status === "ended" ? tx("This live class has ended", "এই লাইভ ক্লাস শেষ") : tx("Live class with your trainer", "প্রশিক্ষকের সঙ্গে লাইভ ক্লাস")}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[13px] text-white/60"><CalendarClock className="h-3.5 w-3.5" />{lv ? `${dateTime(lv.at)} · ${l.minutes} min${!isOn && lv.status === "scheduled" && mins > 0 && mins < 180 ? ` · ${tx(`starts in ${mins} min`, `${mins} মিনিট পরে`)}` : ""}` : tx("Time to be announced", "সময় পরে জানানো হবে")}</p>
                    {lv?.status === "ended" && <p className="mt-1 text-[12.5px] text-white/50">{tx("The recording will appear here once the trainer adds it.", "প্রশিক্ষক রেকর্ডিং দিলে এখানে দেখাবে।")}</p>}
                  </div>
                  {lv && lv.status !== "ended" && <Link href={`/app/live/${c.id}/${l.id}`} className="relative"><Button variant="lime">{isOn ? tx("Join now", "এখনই যোগ দিন") : tx("Open class", "ক্লাস খুলুন")}</Button></Link>}
                </div>
              );
            })()}
            {(l.kind === "quiz" || l.kind === "assignment") && (
              <Card className="p-5"><p className="text-ink-700">{tx("This is an assessed lesson.", "এটি মূল্যায়িত পাঠ।")}</p><Link href={lessonHref(c, l)}><Button className="mt-3">{tx("Open", "খুলুন")} <ArrowRight className="h-4 w-4" /></Button></Link></Card>
            )}

            {/* title + actions */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-ink-500">{L(mod.title)} · {tx(`Lesson ${fi + 1} of ${flow.length}`, `পাঠ ${num(fi + 1)} / ${num(flow.length)}`)}</p>
                <h1 className="mt-1 text-[21px] leading-snug font-semibold tracking-[-0.02em] text-ink-900 sm:text-[23px]">{L(l.title)}</h1>
                <div className="mt-2 flex flex-wrap gap-2"><Badge tone="neutral"><Icon className="mr-1 inline h-3 w-3" />{{ video: tx("Video", "ভিডিও"), reading: tx("Reading", "পাঠ্য"), live: tx("Live session", "লাইভ সেশন"), quiz: tx("Quiz", "কুইজ"), assignment: tx("Assignment", "অ্যাসাইনমেন্ট") }[l.kind]}</Badge><Badge tone="neutral">{tx(`${l.minutes} min`, `${num(l.minutes)} মিনিট`)}</Badge>{done && <Badge tone="success" dot>{tx("Completed", "সম্পন্ন")}</Badge>}</div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" className="rounded-full" onClick={() => setTutor(true)}><MessageCircleQuestion className="h-4 w-4 text-brand-600" />{tx("Ask the assistant", "সহকারীকে জিজ্ঞেস করুন")}</Button>
                <button onClick={() => toast.info(tx("Thanks, report noted", "ধন্যবাদ, রিপোর্ট নেওয়া হয়েছে"), tx("In the real product this goes to the course team.", "আসল পণ্যে এটি কোর্স টিমের কাছে যাবে।"), true)} className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-500 hover:bg-ink-50" aria-label={tx("Report a problem with this lesson", "এই পাঠে সমস্যা জানান")}><Flag className="h-4 w-4" /></button>
              </div>
            </div>

            {/* up next card after completion */}
            <AnimatePresence>
              {done && next && (
                <motion.div initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="flex flex-wrap items-center gap-3 rounded-2xl border border-mint-400/40 bg-[#eef8f3] p-3.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint-400 text-night-900"><Check className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-[12px] text-ink-500">{tx("Nice work. Up next", "দারুণ। এরপর")}</span><span className="block truncate text-[14px] font-semibold text-ink-900">{L(next.title)}</span></span>
                  <Button onClick={() => router.push(lessonHref(c, next))}>{tx("Next lesson", "পরের পাঠ")}<ArrowRight className="h-4 w-4" /></Button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* tabs */}
            <div className="rounded-[20px] border border-black/[0.05] bg-surface shadow-[0_1px_2px_rgba(16,48,42,0.04),0_12px_28px_-16px_rgba(16,48,42,0.14)]">
              <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line px-3 pt-2">
                {TABS.map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`relative px-3 py-2.5 text-[13.5px] font-medium whitespace-nowrap transition-colors ${tab === t ? "text-ink-900" : "text-ink-500 hover:text-ink-800"}`}>
                    {{ overview: tx("Overview", "সারসংক্ষেপ"), notes: tx("Notes", "নোট"), quiz: tx("Quiz", "কুইজ"), resources: tx("Resources", "রিসোর্স") }[t]}
                    {tab === t && <motion.span layoutId="lesson-tab" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand-600" />}
                  </button>
                ))}
              </div>
              <div className="p-5 sm:p-6">
                {tab === "overview" && (
                  <article className="max-w-none space-y-3 text-[14.5px] leading-[1.75] text-ink-700">
                    {l.body ? <p>{L(l.body)}</p> : (
                      <>
                        <p>{tx(`In this lesson we look at "${l.title.en}" through the eyes of a small Bangladeshi business. You'll see a worked example, a common mistake, and one exercise to do before the next lesson.`, `এই পাঠে আমরা একটি ছোট বাংলাদেশি ব্যবসার দৃষ্টিতে "${l.title.bn}" দেখব। একটি উদাহরণ, একটি সাধারণ ভুল এবং পরবর্তী পাঠের আগে করার মতো একটি অনুশীলন থাকবে।`)}</p>
                        <div className="rounded-xl border-l-4 border-gold-400 bg-gold-50/60 px-4 py-3 text-[13.5px]"><strong>{tx("Worked example:", "উদাহরণ:")}</strong> {tx("Rahima's home-catering service in Tangail started with three office lunch customers before printing a single menu card.", "টাঙ্গাইলে রহিমার হোম-ক্যাটারিং সেবা একটিও মেনু কার্ড ছাপানোর আগে তিনজন অফিস-লাঞ্চ গ্রাহক দিয়ে শুরু হয়েছিল।")}</div>
                        <p>{tx("Exercise: write down one assumption about your customers and how you will test it within 7 days. Save it in the Notes tab; your trainer may ask about it in the live class.", "অনুশীলন: গ্রাহক সম্পর্কে একটি অনুমান লিখুন এবং ৭ দিনের মধ্যে কীভাবে যাচাই করবেন তা লিখুন। নোট ট্যাবে সংরক্ষণ করুন; লাইভ ক্লাসে প্রশিক্ষক জিজ্ঞেস করতে পারেন।")}</p>
                      </>
                    )}
                    <p className="text-[11.5px] text-ink-400">{tx("Sample lesson content written for the prototype.", "প্রোটোটাইপের জন্য লেখা নমুনা পাঠ।")}</p>
                  </article>
                )}
                {tab === "notes" && <Notes id={`${user?.id}-${l.id}`} />}
                {tab === "quiz" && (quiz ? (
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-50 text-gold-600"><FileQuestion className="h-5 w-5" /></span>
                    <div className="min-w-0 flex-1"><p className="font-semibold text-ink-900">{L(quiz.title)}</p><p className="text-[12.5px] text-ink-500">{tx(`Module quiz · ${quiz.minutes} min`, `মডিউল কুইজ · ${num(quiz.minutes)} মিনিট`)}{e?.completedLessons.includes(quiz.id) ? ` · ${tx("done", "সম্পন্ন")}` : ""}</p></div>
                    <Link href={lessonHref(c, quiz)}><Button>{tx("Start quiz", "কুইজ শুরু")}<ArrowRight className="h-4 w-4" /></Button></Link>
                  </div>
                ) : <p className="text-[13.5px] text-ink-500">{tx("This module has no quiz. Keep going to the next lesson.", "এই মডিউলে কোনো কুইজ নেই। পরের পাঠে যান।")}</p>)}
                {tab === "resources" && (
                  <ul className="space-y-2">
                    {[[tx("Lesson worksheet", "পাঠের ওয়ার্কশিট"), "PDF · 220 KB"], [tx("Slides from this lesson", "এই পাঠের স্লাইড"), "PDF · 1.4 MB"], [tx("Customer assumption template", "গ্রাহক অনুমান টেমপ্লেট"), "XLSX · 18 KB"]].map(([n, m]) => (
                      <li key={n}><button onClick={() => toast.info(tx("Download started (DEMO)", "ডাউনলোড শুরু (DEMO)"), tx("Sample files are not real in this prototype.", "এই প্রোটোটাইপে নমুনা ফাইল আসল নয়।"), true)} className="flex w-full items-center gap-3 rounded-xl border border-black/[0.06] p-3 text-left hover:bg-ink-50">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><FileText className="h-[18px] w-[18px]" /></span>
                        <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-medium text-ink-900">{n}</span><span className="text-[11.5px] text-ink-500">{m} · {tx("sample", "নমুনা")}</span></span>
                        <Download className="h-4 w-4 text-ink-400" />
                      </button></li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="sticky bottom-3 z-10 flex items-center justify-between gap-2 rounded-2xl border border-black/[0.06] bg-surface/95 p-2.5 shadow-[0_18px_40px_-20px_rgba(16,48,42,0.45)] backdrop-blur">
              <Button variant="ghost" disabled={!prev} onClick={() => prev && router.push(lessonHref(c, prev))}><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">{tx("Previous", "আগের")}</span></Button>
              {e && l.kind !== "quiz" && l.kind !== "assignment" && (
                done ? <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-1.5 text-[13px] font-medium text-success-600"><CheckCircle2 className="h-4 w-4" />{tx("Done", "সম্পন্ন")}</motion.span>
                : <Button variant="gold" onClick={markDone}><CheckCircle2 className="h-4 w-4" /><span className="sm:hidden">{tx("Complete", "সম্পন্ন")}</span><span className="hidden sm:inline">{tx("Mark complete", "সম্পন্ন চিহ্নিত করুন")}</span></Button>
              )}
              {next ? <Button onClick={() => router.push(lessonHref(c, next))}><span className="sm:hidden">{tx("Next", "পরের")}</span><span className="hidden sm:inline">{tx("Next lesson", "পরের পাঠ")}</span><ArrowRight className="h-4 w-4" /></Button> : <Link href={`/app/learn/${c.id}/capstone`}><Button>{tx("Capstone", "ক্যাপস্টোন")}<ArrowRight className="h-4 w-4" /></Button></Link>}
            </div>
            <Sheet open={tutor} onOpenChange={setTutor} side="right" title={tx("Learning assistant", "শেখার সহকারী")} widthClass="w-[380px]"><div className="h-screen"><AiTutor context={`${c.id}/${l.id}`} /></div></Sheet>
          </motion.div>
        );
      }}
    </CourseFrame>
  );
}
