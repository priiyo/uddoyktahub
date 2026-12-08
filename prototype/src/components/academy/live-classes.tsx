"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { CalendarPlus, Radio, Video } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { Panel } from "@/components/ent/kit";
import { LiveEditor } from "@/components/academy/lesson-media";
import { PROVIDERS, ensureLiveSchedule, liveItems, minsTo, scheduleLive, startLive, type LiveItem } from "@/services/live";
import type { LessonLive } from "@/data/types";

/** Re-render every 20 s so "starts in" labels stay true. */
function useNow(ms = 20000) {
  const [t, setT] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setT(Date.now()), ms); return () => clearInterval(id); }, [ms]);
  return t;
}

function whenLabel(i: LiveItem, t: number, tx: (en: string, bn: string) => string, dateTime: (d: string) => string) {
  const m = minsTo(i, t);
  if (i.live.status === "live") return tx("Live now", "এখন লাইভ");
  if (i.live.status === "ended" || t > i.end) return tx("Ended", "শেষ");
  if (m <= 0) return tx("Starting now", "এখনই শুরু");
  if (m < 60) return tx(`Starts in ${m} min`, `${m} মিনিট পরে`);
  return dateTime(i.live.at);
}

/** Trainer dashboard: the week's live classes with Go live, room and recording actions, plus scheduling. DEMO. */
export function LiveClassesPanel({ trainerId }: { trainerId: string }) {
  const { tx, L, dateTime, lang } = useI18n();
  const st = useApp();
  const router = useRouter();
  const reduce = useReducedMotion();
  const t = useNow();
  const [open, setOpen] = useState(false);
  useEffect(() => { ensureLiveSchedule(); }, []);
  const courses = st.courses.filter((c) => c.trainerId === trainerId);
  const items = liveItems(courses).filter((i) => !(i.live.status === "ended" && i.lesson.kind === "video"));
  const shown = items.filter((i) => i.end > t - 3 * 86400000).slice(0, 5);
  const days = Array.from({ length: 7 }, (_, k) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + k); return d; });
  const [form, setForm] = useState({ courseId: courses[0]?.id ?? "", module: 0, title: "" });
  const [live, setLive] = useState<LessonLive | undefined>();
  const fc = courses.find((c) => c.id === form.courseId);

  return (
    <Panel icon="cal" tone="#b4412f" title={tx("Live classes", "লাইভ ক্লাস")} sub={tx("Schedule, go live, then add the recording.", "সময় ঠিক করুন, লাইভে যান, পরে রেকর্ডিং দিন।")}
      action={<Button size="sm" variant="secondary" onClick={() => setOpen(true)}><CalendarPlus className="h-4 w-4" />{tx("Schedule", "নির্ধারণ")}</Button>}>
      <div className="mb-4 grid grid-cols-7 gap-1.5">
        {days.map((d, k) => {
          const n = items.filter((i) => new Date(i.start).toDateString() === d.toDateString()).length;
          return (
            <div key={k} className={`rounded-xl px-1 py-2 text-center ${k === 0 ? "bg-night-900 text-white" : "bg-[#f3f7f4] text-ink-700"}`}>
              <p className={`text-[10.5px] ${k === 0 ? "text-white/60" : "text-ink-500"}`}>{d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { weekday: "short" })}</p>
              <p className="text-[15px] font-semibold tabular">{d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric" })}</p>
              <span className="mt-1 flex h-1.5 justify-center gap-0.5">{Array.from({ length: Math.min(n, 3) }, (_, j) => <span key={j} className="h-1.5 w-1.5 rounded-full bg-[#e5484d]" />)}</span>
            </div>
          );
        })}
      </div>
      {shown.length === 0 ? <p className="text-[13px] text-ink-500">{tx("No live classes yet. Schedule one, or add a live lesson in a course.", "এখনো লাইভ ক্লাস নেই। একটি নির্ধারণ করুন বা কোর্সে লাইভ পাঠ যোগ করুন।")}</p> : (
        <ul className="space-y-2">
          {shown.map((i) => {
            const m = minsTo(i, t);
            const isLive = i.live.status === "live";
            const soon = !isLive && i.live.status !== "ended" && m <= 15 && t < i.end;
            const over = i.live.status === "ended" || (t > i.end && !isLive);
            return (
              <li key={i.lesson.id} className={`flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2.5 ${isLive ? "border-[#e5484d]/30 bg-[#fdecea]" : soon ? "border-lime-300 bg-[#f6fbe9]" : "border-line"}`}>
                <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isLive ? "bg-[#e5484d] text-white" : "bg-[#fdecea] text-[#b4412f]"}`}>
                  {isLive && !reduce && <motion.span className="absolute inset-0 rounded-xl bg-[#e5484d]" animate={{ scale: [1, 1.35], opacity: [0.5, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />}
                  <Radio className="relative h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium text-ink-900">{L(i.lesson.title)}</p>
                  <p className="truncate text-[11.5px] text-ink-500">{L(i.course.title)} · {PROVIDERS[i.live.provider]} · <span className={isLive ? "font-semibold text-[#c2362f]" : soon ? "font-semibold text-success-700" : ""}>{whenLabel(i, t, tx, dateTime)}</span></p>
                </div>
                {isLive ? <Link href={`/app/live/${i.course.id}/${i.lesson.id}`}><Button size="sm">{tx("Open room", "রুম খুলুন")}</Button></Link>
                  : over ? <Link href={`/app/live/${i.course.id}/${i.lesson.id}`}><Button size="sm" variant="secondary"><Video className="h-4 w-4" />{tx("Add recording", "রেকর্ডিং দিন")}</Button></Link>
                  : <Button size="sm" variant={soon ? "lime" : "secondary"} onClick={() => { startLive(i.course.id, i.lesson.id); router.push(`/app/live/${i.course.id}/${i.lesson.id}`); }}>{tx("Go live", "লাইভ শুরু")}</Button>}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-[11px] text-ink-400">DEMO · {tx("No real call starts; the room is a sample screen.", "আসল কল শুরু হয় না; রুমটি নমুনা স্ক্রিন।")}</p>

      <Dialog open={open} onOpenChange={setOpen} title={tx("Schedule a live class", "লাইভ ক্লাস নির্ধারণ")} description={tx("It is added to the course as a live lesson and enrolled learners are notified.", "এটি কোর্সে লাইভ পাঠ হিসেবে যোগ হবে এবং ভর্তি শিক্ষার্থীরা নোটিফিকেশন পাবেন।")}
        footer={<Button disabled={!fc || form.title.trim().length < 4 || !live?.link} onClick={() => { scheduleLive(form.courseId, form.module, form.title.trim(), live!); setOpen(false); setForm({ ...form, title: "" }); setLive(undefined); toast.success(tx("Live class scheduled", "লাইভ ক্লাস নির্ধারিত"), tx("Learners were notified (DEMO).", "শিক্ষার্থীদের জানানো হয়েছে (ডেমো)।")); }}><CalendarPlus className="h-4 w-4" />{tx("Schedule", "নির্ধারণ")}</Button>}>
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={tx("Course", "কোর্স")}><Select value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value, module: 0 })}>{courses.map((c) => <option key={c.id} value={c.id}>{L(c.title)}</option>)}</Select></Field>
            <Field label={tx("Module", "মডিউল")}><Select value={form.module} onChange={(e) => setForm({ ...form, module: Number(e.target.value) })}>{fc?.modules.map((m, i) => <option key={m.id} value={i}>{L(m.title)}</option>)}</Select></Field>
          </div>
          <Field label={tx("Class title", "ক্লাসের শিরোনাম")}><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={tx("e.g. Live Q&A: pricing your first offer", "যেমন লাইভ প্রশ্নোত্তর: প্রথম অফারের দাম")} /></Field>
          <LiveEditor value={live} onChange={setLive} />
        </div>
      </Dialog>
    </Panel>
  );
}

/** Learner alert: shows when one of their live classes is live or starts within the hour. */
export function LiveAlert({ userId, className = "" }: { userId: string; className?: string }) {
  const { tx, L } = useI18n();
  const st = useApp();
  const reduce = useReducedMotion();
  const t = useNow(15000);
  useEffect(() => { ensureLiveSchedule(); }, []);
  const mine = st.courses.filter((c) => st.enrollments.some((e) => e.userId === userId && e.courseId === c.id && e.status === "active"));
  const next = liveItems(mine).find((i) => i.live.status === "live" || (i.live.status === "scheduled" && minsTo(i, t) <= 60 && t < i.end));
  if (!next) return null;
  const isLive = next.live.status === "live";
  const m = Math.max(0, minsTo(next, t));
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className={`flex flex-wrap items-center gap-3 rounded-2xl bg-night-900 px-4 py-3 text-white ${className}`} role="status">
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e5484d]">
        {!reduce && <motion.span className="absolute inset-0 rounded-xl bg-[#e5484d]" animate={{ scale: [1, 1.4], opacity: [0.5, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />}
        <Radio className="relative h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold">{isLive ? tx("Your live class is on now", "আপনার লাইভ ক্লাস চলছে") : m <= 0 ? tx("Your live class starts now", "আপনার লাইভ ক্লাস এখনই শুরু") : tx(`Live class starts in ${m} min`, `লাইভ ক্লাস ${m} মিনিট পরে শুরু`)}</p>
        <p className="truncate text-[12px] text-white/60">{L(next.lesson.title)} · {L(next.course.title)}</p>
      </div>
      <Link href={`/app/live/${next.course.id}/${next.lesson.id}`}><Button size="sm" variant="lime">{isLive ? tx("Join now", "এখনই যোগ দিন") : tx("Open class", "ক্লাস খুলুন")}</Button></Link>
    </motion.div>
  );
}
