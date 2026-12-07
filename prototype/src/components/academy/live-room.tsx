"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft, CalendarClock, ExternalLink, PhoneOff, Radio, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty";
import { toast } from "@/components/ui/toast";
import { PROVIDERS, endLive, startLive } from "@/services/live";

/**
 * Live class page (FR-LMS-003 instructor-led formats; SRS 2.6 video meeting provider for virtual classes).
 * The class itself runs on the external meeting link; this page shows the schedule and lets the trainer
 * mark it started or ended. DEMO: no real call is created.
 */
export function LiveRoom({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const { tx, L, dateTime, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const c = st.courses.find((x) => x.id === courseId);
  const l = c?.modules.flatMap((m) => m.lessons).find((x) => x.id === lessonId);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 15000); return () => clearInterval(t); }, []);
  if (!user) return null;
  if (!c || !l || !l.live) return <EmptyState title={tx("Class not found", "ক্লাস পাওয়া যায়নি")} />;
  const live = l.live;
  const host = user.id === c.trainerId;
  const enrolled = st.enrollments.filter((e) => e.courseId === c.id && e.status === "active").length;
  const isLive = live.status === "live";
  const ended = live.status === "ended";
  const mins = Math.round((new Date(live.at).getTime() - Date.now()) / 60000);
  const provider = PROVIDERS[live.provider];

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={host ? "/app/train" : `/app/learn/${c.id}/${l.id}`} className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-600 hover:text-ink-900"><ArrowLeft className="h-4 w-4" />{tx("Back", "ফিরে যান")}</Link>
      <div className="overflow-hidden rounded-[24px] bg-night-900 text-white">
        <div className="relative p-6 sm:p-8">
          <div className="spot-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
          <div className="relative flex items-start gap-4">
            <span className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${isLive ? "bg-[#e5484d]" : "bg-white/10"}`}>
              {isLive && <motion.span className="absolute inset-0 rounded-2xl bg-[#e5484d]" animate={{ scale: [1, 1.35], opacity: [0.5, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />}
              <Radio className={`relative h-6 w-6 ${isLive ? "text-white" : "text-[#ff8a7a]"}`} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] text-white/55">{L(c.title)}</p>
              <h1 className="mt-0.5 text-[20px] leading-snug font-semibold sm:text-[22px]">{L(l.title)}</h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-white/65">
                <span className="flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" />{dateTime(live.at)} · {num(live.minutes)} {tx("min", "মিনিট")}</span>
                <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{tx(`${enrolled} enrolled`, `${num(enrolled)} জন ভর্তি`)}</span>
              </p>
            </div>
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${isLive ? "bg-[#e5484d]" : "bg-white/10 text-white/70"}`}>{isLive ? "LIVE" : ended ? tx("Ended", "শেষ") : mins > 0 ? tx(`In ${mins} min`, `${num(mins)} মিনিট পরে`) : tx("Starting", "শুরু হচ্ছে")}</span>
          </div>
          <div className="relative mt-6 flex flex-wrap gap-2">
            {!ended && <a href={live.link} target="_blank" rel="noreferrer"><Button variant="lime"><ExternalLink className="h-4 w-4" />{tx(`Join on ${provider}`, `${provider}-এ যোগ দিন`)}</Button></a>}
            {host && live.status === "scheduled" && <Button variant="secondary" onClick={() => { startLive(c.id, l.id); toast.success(tx("Class marked as started", "ক্লাস শুরু হিসেবে চিহ্নিত"), tx("Enrolled learners were notified (DEMO).", "ভর্তি শিক্ষার্থীদের জানানো হয়েছে (ডেমো)।")); }}>{tx("Start class", "ক্লাস শুরু")}</Button>}
            {host && isLive && <Button variant="danger" onClick={() => { endLive(c.id, l.id); toast.info(tx("Class marked as ended", "ক্লাস শেষ হিসেবে চিহ্নিত")); }}><PhoneOff className="h-4 w-4" />{tx("End class", "ক্লাস শেষ")}</Button>}
          </div>
        </div>
        <p className="border-t border-white/10 px-6 py-3 text-[11.5px] text-white/45 sm:px-8">DEMO · {tx("The class runs on the meeting link. No real meeting is created in this prototype.", "ক্লাস চলে মিটিং লিংকে। এই প্রোটোটাইপে আসল মিটিং তৈরি হয় না।")}</p>
      </div>
      {host && ended && <p className="mt-4 text-[13px] text-ink-600">{tx("Attendance for this class can be recorded from the cohort attendance page.", "এই ক্লাসের উপস্থিতি ব্যাচের উপস্থিতি পেজ থেকে নেওয়া যায়।")} <Link href="/app/train/cohorts" className="font-semibold text-brand-700 hover:underline">{tx("My cohorts", "আমার ব্যাচ")}</Link></p>}
    </div>
  );
}
