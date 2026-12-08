"use client";
import { LiveAlert } from "@/components/academy/live-classes";
import { AiEntryCard } from "@/components/academy/ai-entry";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, CalendarClock, Check, CheckCircle2, Compass, GraduationCap, Lightbulb, LineChart, Plus, Rocket, Store, UserRound, Wallet } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession, useUserName } from "@/hooks/use-session";
import { Cover } from "@/components/shared/cards";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox, Input } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { useNow } from "@/components/academy/catalogue-parts";
import { readiness, milestones, READINESS } from "@/services/ent";
import { coursePct, lessonsOf, resumeLesson } from "@/services/academy";
import { audit } from "@/services/core";
import { cn, uid, daysFromNow } from "@/lib/utils";
import { EASE, EntHero, FnFooter, Panel, Ring, ghostOnDark, useCount } from "./kit";

const STAGES = [
  { key: "learn", icon: GraduationCap, en: "Learn", bn: "শিখুন", href: "/app/learn" },
  { key: "build", icon: Lightbulb, en: "Build", bn: "গড়ুন", href: "/app/studio/dashboard" },
  { key: "launch", icon: Rocket, en: "Launch", bn: "চালু", href: "/app/studio/publish" },
  { key: "earn", icon: Wallet, en: "Earn", bn: "আয়", href: "/app/orders" },
  { key: "scale", icon: LineChart, en: "Scale", bn: "বড় হোন", href: "/app/incubation/dashboard" },
];

function greeting(tx: (a: string, b: string) => string) {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Dhaka" }).format(new Date()));
  return h < 12 ? tx("Good morning", "শুভ সকাল") : h < 17 ? tx("Good afternoon", "শুভ অপরাহ্ন") : tx("Good evening", "শুভ সন্ধ্যা");
}

/** Five stage nodes on a line; a lime dot travels up to where the person is now. */
function StageTrack({ at }: { at: number }) {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const pct = (at / (STAGES.length - 1)) * 100;
  return (
    <div className="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10 sm:p-5">
      <p className="text-[12px] text-white/55">{tx("Your path", "আপনার পথ")}</p>
      <div className="relative mt-4 px-2">
        <div className="absolute top-[18px] right-6 left-6 h-[2px] bg-white/10" aria-hidden>
          <motion.div className="h-full origin-left bg-lime-300" initial={{ scaleX: reduce ? pct / 100 : 0 }} animate={{ scaleX: pct / 100 }} transition={{ duration: 1.3, delay: 0.3, ease: EASE }} />
          {!reduce && <motion.span className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime-300 shadow-[0_0_0_4px_rgba(200,241,105,0.25)]" animate={{ left: ["0%", `${pct}%`] }} transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1.2, ease: "easeInOut", delay: 1.6 }} />}
        </div>
        <ol className="relative grid grid-cols-5">
          {STAGES.map((s, i) => {
            const st = i < at ? "done" : i === at ? "now" : "next";
            return (
              <li key={s.key} className="flex flex-col items-center text-center">
                <Link href={s.href} className="group flex flex-col items-center" aria-current={st === "now" ? "step" : undefined}>
                  <motion.span initial={reduce ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 + i * 0.1, type: "spring", stiffness: 320, damping: 18 }} className={cn("relative flex h-9 w-9 items-center justify-center rounded-full transition-transform group-hover:scale-110", st === "done" ? "bg-mint-400 text-night-900" : st === "now" ? "bg-lime-300 text-night-900" : "bg-night-800 text-white/40 ring-1 ring-white/10")}>
                    {st === "now" && !reduce && <span className="absolute inset-0 animate-ping rounded-full bg-lime-300/40" />}
                    {st === "done" ? <Check className="relative h-4 w-4" /> : <s.icon className="relative h-4 w-4" />}
                  </motion.span>
                  <span className={cn("mt-2 text-[11.5px] font-medium", st === "next" ? "text-white/40" : "text-white/85")}>{tx(s.en, s.bn)}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/** Shown to a brand-new entrepreneur so the first screen is never empty. */
function GettingStarted({ hasProfile, hasCourse, hasStudio }: { hasProfile: boolean; hasCourse: boolean; hasStudio: boolean }) {
  const { tx, L, bdt } = useI18n();
  const reduce = useReducedMotion();
  const course = useApp((s) => s.courses.find((c) => c.id === "c_found"));
  const steps = [
    { ok: hasProfile, icon: UserRound, t: tx("Tell us about your business idea", "আপনার ব্যবসার ধারণা জানান"), s: tx("2 minutes. Helps us suggest the right course.", "২ মিনিট। সঠিক কোর্স বেছে দিতে সাহায্য করে।"), href: "/app/start/onboarding" },
    { ok: hasCourse, icon: GraduationCap, t: tx("Join your first course", "প্রথম কোর্সে যোগ দিন"), s: tx("Start free, or join a sponsored cohort.", "ফ্রি শুরু করুন, বা স্পনসরকৃত ব্যাচে যোগ দিন।"), href: "/programmes" },
    { ok: hasStudio, icon: Lightbulb, t: tx("Open your Business Studio", "বিজনেস স্টুডিও খুলুন"), s: tx("Where your idea becomes a priced offer.", "যেখানে আপনার ধারণা দামসহ অফারে রূপ নেয়।"), href: "/app/studio" },
  ];
  const done = steps.filter((s) => s.ok).length;
  return (
    <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
      <Panel icon="flag" tone="#0f5c4d" title={tx("Get started in three steps", "তিন ধাপে শুরু করুন")} sub={tx(`${done} of 3 done`, `৩টির মধ্যে ${done}টি সম্পন্ন`)}>
        <ol className="space-y-2.5">
          {steps.map((s, i) => (
            <motion.li key={s.href} initial={reduce ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.1, duration: 0.5, ease: EASE }}>
              <Link href={s.href} className={cn("group flex items-center gap-4 rounded-2xl border p-3.5 transition", s.ok ? "border-mint-400/30 bg-[#eefaf4]" : "border-black/[0.06] hover:border-brand-600/30 hover:bg-ink-50/50")}>
                <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", s.ok ? "bg-mint-400 text-night-900" : "bg-night-900 text-lime-300")}>{s.ok ? <Check className="h-5 w-5" /> : <s.icon className="h-5 w-5" />}</span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[14px] font-semibold", s.ok ? "text-ink-500 line-through" : "text-ink-900")}>{s.t}</span>
                  <span className="block text-[12.5px] text-ink-500">{s.s}</span>
                </span>
                {!s.ok && <ArrowRight className="h-4 w-4 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />}
              </Link>
            </motion.li>
          ))}
        </ol>
      </Panel>
      {course && (
        <Panel delay={0.1} className="overflow-hidden p-0">
          <Link href={`/programmes/${course.slug}`} className="group block">
            <div className="relative h-40 overflow-hidden">
              <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.05]"><Cover hue={course.hue} photoId={course.id} src={course.cover} width={600} className="h-full w-full" /></div>
              <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[11.5px] font-semibold text-night-900">{tx("Suggested first course", "প্রথম কোর্স হিসেবে প্রস্তাবিত")}</span>
            </div>
            <div className="p-5">
              <p className="text-[15px] font-semibold text-ink-900">{L(course.title)}</p>
              <p className="mt-1 text-[12.5px] text-ink-500">{tx("14 hours · Bangla and English · free in a sponsored cohort", "১৪ ঘণ্টা · বাংলা ও ইংরেজি · স্পনসরকৃত ব্যাচে ফ্রি")}</p>
              <p className="mt-3 flex items-center justify-between text-[13px]"><span className="font-semibold text-ink-900">{bdt(course.price)}</span><span className="flex items-center gap-1 font-semibold text-brand-700">{tx("View course", "কোর্স দেখুন")}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span></p>
            </div>
          </Link>
        </Panel>
      )}
    </div>
  );
}

function MentorCountdown({ slot }: { slot: string }) {
  const { tx, num } = useI18n();
  const now = useNow(30_000);
  if (now === null) return null;
  const ms = new Date(slot).getTime() - now;
  if (ms <= 0) return null;
  const d = Math.floor(ms / 86_400_000), h = Math.floor((ms % 86_400_000) / 3_600_000), m = Math.floor((ms % 3_600_000) / 60_000);
  return <span className="tabular">{d > 0 ? tx(`in ${d}d ${h}h`, `${num(d)} দিন ${num(h)} ঘণ্টা পরে`) : tx(`in ${h}h ${m}m`, `${num(h)} ঘণ্টা ${num(m)} মিনিট পরে`)}</span>;
}

/** D06 Entrepreneur home. */
export function EntHome() {
  const { tx, L, num, date, dateTime, lang } = useI18n();
  const { user } = useSession();
  const state = useApp();
  const name = useUserName();
  const reduce = useReducedMotion();
  const [newTask, setNewTask] = useState("");
  const rScore = useCount(user ? readiness(state, user.id).score : 0);
  if (!user) return null;
  const r = readiness(state, user.id);
  const ms = milestones(state, user.id);
  const ws = state.studios.find((w) => w.ownerId === user.id);
  const prof = state.entProfiles.find((p) => p.id === user.id);
  const myTasks = state.tasks.filter((t) => t.userId === user.id).sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due));
  const mentorReq = state.mentorRequests.filter((m) => m.menteeId === user.id && m.status !== "declined").sort((a, b) => a.slot.localeCompare(b.slot));
  const upcoming = mentorReq.find((m) => m.status === "accepted" && new Date(m.slot) > new Date());
  const stageIdx = ms[3].at ? 3 : ms[1].at ? 2 : ws ? 1 : 0;
  const quote = state.quotes.find((q) => q.sellerId === user.id && q.status === "shortlisted");
  const active = state.enrollments.filter((e) => e.userId === user.id && e.status === "active");
  const current = active.sort((a, b) => (b.lastLessonId ? 1 : 0) - (a.lastLessonId ? 1 : 0))[0];
  const cc = current && state.courses.find((c) => c.id === current.courseId);
  const nextLesson = cc && current ? resumeLesson(cc, current.completedLessons) : undefined;
  const firstRun = active.length === 0 && !ws;
  const missing = READINESS.filter((c) => !r.done[c.key]).slice(0, 3);
  const openTasks = myTasks.filter((t) => !t.done).length;
  const first = (lang === "bn" ? user.nameBn : user.name).split(" ")[0];

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTask.trim()) return;
    state.add("tasks", { id: uid("tk"), userId: user!.id, title: { en: newTask.trim(), bn: newTask.trim() }, due: daysFromNow(7), done: false, source: "custom" });
    setNewTask("");
    toast.success(tx("Task added", "কাজ যোগ হয়েছে"));
  }

  return (
    <div>
      <LiveAlert userId={user!.id} className="mb-4" />
      <EntHero
        eyebrow={<><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold text-white/80">D06</span> {tx("Entrepreneur home", "উদ্যোক্তা হোম")}</>}
        title={`${greeting(tx)}, ${first}`}
        sub={firstRun
          ? tx("Welcome. Three short steps below will get you from idea to your first course.", "স্বাগতম। নিচের তিনটি ছোট ধাপে ধারণা থেকে প্রথম কোর্সে পৌঁছে যাবেন।")
          : nextLesson
            ? <>{tx("Next up:", "এর পরে:")} <span className="text-white">{L(nextLesson.title)}</span>{openTasks > 0 && <> · {tx(`${openTasks} tasks open`, `${num(openTasks)}টি কাজ বাকি`)}</>}</>
            : tx("Here's where your business stands today.", "আজ আপনার ব্যবসা কোথায় দাঁড়িয়ে।")}
        actions={
          <>
            {cc && nextLesson ? (
              <Link href={`/app/learn/${cc.id}/${nextLesson.id}`}><Button variant="lime">{tx("Continue learning", "শেখা চালিয়ে যান")}<ArrowRight className="h-4 w-4" /></Button></Link>
            ) : (
              <Link href="/programmes"><Button variant="lime"><Compass className="h-4 w-4" />{tx("Find a course", "কোর্স খুঁজুন")}</Button></Link>
            )}
            <Link href="/app/studio/dashboard"><Button variant="ghost" className={ghostOnDark}><Lightbulb className="h-4 w-4" />{tx("Business Studio", "বিজনেস স্টুডিও")}</Button></Link>
          </>
        }
        art={<StageTrack at={stageIdx} />}
      />

      <AiEntryCard context="home" />

      {firstRun && <GettingStarted hasProfile={!!prof?.completed} hasCourse={active.length > 0} hasStudio={!!ws} />}

      {!firstRun && (
        <div className="mb-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {/* Up next */}
          {cc && nextLesson && current ? (
            <Panel icon="play" tone="#3c4aa8" title={tx("Pick up where you left off", "যেখানে থেমেছিলেন")} className="overflow-hidden">
              <Link href={`/app/learn/${cc.id}/${nextLesson.id}`} className="group flex gap-4">
                <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl"><div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.06]"><Cover hue={cc.hue} photoId={cc.id} src={cc.cover} width={240} className="h-full w-full" /></div></div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-[12px] text-ink-500">{L(cc.title)}</p>
                  <p className="mt-0.5 line-clamp-2 text-[14px] leading-snug font-semibold text-ink-900">{L(nextLesson.title)}</p>
                  <p className="mt-1 text-[12px] text-ink-500">{tx(`${nextLesson.minutes} min`, `${num(nextLesson.minutes)} মিনিট`)}</p>
                </div>
              </Link>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100"><motion.div className="h-full rounded-full bg-academy-600" initial={{ width: 0 }} whileInView={{ width: `${coursePct(cc, current.completedLessons)}%` }} viewport={{ once: true }} transition={{ duration: 1, ease: EASE }} /></div>
                <span className="text-[12px] font-semibold text-ink-900 tabular">{num(coursePct(cc, current.completedLessons))}%</span>
              </div>
            </Panel>
          ) : (
            <Panel icon="book" tone="#3c4aa8" title={tx("Learning", "শেখা")}><p className="text-[13px] text-ink-500">{tx("No course in progress.", "কোনো কোর্স চলছে না।")}</p><Link href="/programmes"><Button size="sm" className="mt-3">{tx("Find a course", "কোর্স খুঁজুন")}</Button></Link></Panel>
          )}

          {/* Readiness */}
          <Panel delay={0.06} icon="gauge" tone="#b04a1e" title={tx("Business readiness", "ব্যবসায়িক প্রস্তুতি")} action={<Link href="/app/start/readiness" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("Action plan", "কর্মপরিকল্পনা")}</Link>}>
              <div className="flex items-center gap-4">
                <Ring value={r.score} size={92} stroke={8}><span className="text-center"><span className="block text-[22px] leading-none font-semibold text-ink-900 tabular">{num(rScore)}</span><span className="text-[10.5px] text-ink-500">/ {num(100)}</span></span></Ring>
                <ul className="min-w-0 flex-1 space-y-1.5">
                  {missing.map((m) => (
                    <li key={m.key}><Link href={m.href} className="group flex items-center gap-2 text-[12.5px] text-ink-600 hover:text-ink-900"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400" /><span className="truncate">{L(m.label)}</span><span className="ml-auto shrink-0 text-[11px] text-ink-400">+{num(m.weight)}</span></Link></li>
                  ))}
                  {missing.length === 0 && <li className="text-[12.5px] text-success-700">{tx("Every criterion met.", "সব মানদণ্ড পূরণ।")}</li>}
                </ul>
              </div>
          </Panel>

          {/* Mentor */}
          <Panel delay={0.12} icon="cal" tone="#3c4aa8" title={tx("Next mentor session", "পরের মেন্টর সেশন")} action={<Link href="/app/mentors" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("Mentors", "মেন্টর")}</Link>} className="md:col-span-2 xl:col-span-1">
            {upcoming ? (() => {
              const m = state.mentors.find((x) => x.id === upcoming.mentorId);
              const mu = m && state.users.find((u) => u.id === m.userId);
              return (
                <div className="flex items-center gap-3">
                  {mu && <Avatar src={mu.photo} name={mu.name} hue={mu.avatarHue} size={44} />}
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-ink-900">{mu ? name(mu.id) : ""}</p>
                    <p className="truncate text-[12.5px] text-ink-500">{upcoming.topic}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-[12.5px] font-medium text-brand-700"><CalendarClock className="h-3.5 w-3.5" />{dateTime(upcoming.slot)} · <MentorCountdown slot={upcoming.slot} /></p>
                  </div>
                </div>
              );
            })() : (
              <div className="flex items-center justify-between gap-3"><p className="text-[13px] text-ink-500">{tx("No session booked.", "কোনো সেশন বুক করা নেই।")}</p><Link href="/app/mentors"><Button size="sm" variant="secondary">{tx("Book one", "বুক করুন")}</Button></Link></div>
            )}
          </Panel>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* Tasks */}
        <Panel icon="check" tone="#0f5c4d" title={tx("This week's tasks", "এই সপ্তাহের কাজ")} sub={tx(`${openTasks} open`, `${num(openTasks)}টি বাকি`)}>
          <ul className="divide-y divide-line">
            <AnimatePresence initial={false}>
              {myTasks.map((t) => {
                const overdue = !t.done && new Date(t.due) < new Date();
                return (
                  <motion.li key={t.id} layout initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-3 py-2.5">
                    <Checkbox checked={t.done} onChange={(v) => { state.patch("tasks", t.id, { done: v }); audit(v ? "task.complete" : "task.reopen", "task", t.id); if (v) toast.success(tx("Nice work!", "দারুণ!"), L(t.title)); }} />
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-[13.5px] transition-colors", t.done ? "text-ink-400 line-through" : "text-ink-900")}>{L(t.title)}</p>
                      <p className={cn("text-[11.5px]", overdue ? "text-danger-600" : "text-ink-400")}>{overdue ? tx("Overdue · ", "মেয়াদোত্তীর্ণ · ") : tx("Due ", "নির্ধারিত ")}{date(t.due, "short")}{t.source === "mentor" && tx(" · from your mentor", " · মেন্টরের কাছ থেকে")}</p>
                    </div>
                    {t.href && !t.done && <Link href={t.href} className="shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold text-brand-700 hover:bg-brand-50">{tx("Open", "খুলুন")}</Link>}
                  </motion.li>
                );
              })}
            </AnimatePresence>
            {myTasks.length === 0 && <li className="py-4 text-[13px] text-ink-500">{tx("Nothing here yet. Add your first task below.", "এখনো কিছু নেই। নিচে প্রথম কাজ যোগ করুন।")}</li>}
          </ul>
          <form onSubmit={addTask} className="mt-3 flex gap-2">
            <Input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder={tx("Add a task…", "কাজ যোগ করুন…")} aria-label={tx("New task", "নতুন কাজ")} className="h-9" />
            <Button type="submit" size="sm" variant="secondary" disabled={!newTask.trim()}><Plus className="h-3.5 w-3.5" />{tx("Add", "যোগ")}</Button>
          </form>
        </Panel>

        {/* Milestones */}
        <Panel delay={0.08} icon="flag" tone="#0f5c4d" title={tx("Milestones", "মাইলফলক")} action={<Link href="/app/milestones" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("All", "সব")}</Link>}>
          <ol className="relative">
            <span className="absolute top-3 bottom-3 left-[11px] w-[2px] bg-ink-100" aria-hidden />
            <motion.span className="absolute top-3 left-[11px] w-[2px] origin-top bg-mint-400" style={{ height: `calc(${(ms.filter((m) => m.at).length / ms.length) * 100}% - 12px)` }} initial={{ scaleY: reduce ? 1 : 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 1.2, ease: EASE }} aria-hidden />
            {ms.map((m, i) => (
              <motion.li key={m.key} initial={reduce ? false : { opacity: 0, x: -6 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.12 }} className="relative flex gap-3 pb-4 last:pb-0">
                <span className={cn("relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full", m.at ? "bg-mint-400 text-night-900" : "border-2 border-ink-200 bg-surface")}>{m.at && <CheckCircle2 className="h-4 w-4" />}</span>
                <div className="min-w-0">
                  <p className={cn("text-[13.5px] font-medium", m.at ? "text-ink-900" : "text-ink-400")}>{L(m.label)}</p>
                  <p className="truncate text-[11.5px] text-ink-400">{m.at ? date(m.at) : tx("Not yet", "এখনো নয়")}</p>
                </div>
              </motion.li>
            ))}
          </ol>
          {quote && (
            <Link href="/app/sell/rfqs" className="mt-4 flex items-center gap-3 rounded-xl border border-gold-200 bg-gold-50 p-3 transition-colors hover:bg-gold-100/60">
              <Store className="h-4 w-4 shrink-0 text-gold-600" />
              <span className="text-[12.5px] text-gold-700">{tx("Your quote was shortlisted. Open your Seller workspace to follow up.", "আপনার কোটেশন শর্টলিস্ট হয়েছে। ফলো-আপের জন্য বিক্রেতা ওয়ার্কস্পেস খুলুন।")}</span>
            </Link>
          )}
        </Panel>
      </div>

      <FnFooter id="D06" />
    </div>
  );
}
