"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Flag, Package, ShoppingBag, Store, BadgeCheck } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { SimNotice } from "@/components/ui/demo";
import { READINESS, readiness, milestones } from "@/services/ent";
import { EntHero, Panel, Ring, EASE, useCount } from "@/components/ent/kit";
import { cn } from "@/lib/utils";

/** E-03 readiness score and action plan (FR-ENT-003/004). */
export function ReadinessPage() {
  const { tx, L, num, date } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  const r = readiness(st, user?.id ?? "");
  const n = useCount(r.score);
  if (!user) return null;
  const tasks = st.tasks.filter((t) => t.userId === user.id && !t.done);
  const left = READINESS.filter((c) => !r.done[c.key]);
  const done = READINESS.filter((c) => r.done[c.key]);
  const next = left[0];
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={tx("Business readiness", "ব্যবসায়িক প্রস্তুতি")}
        title={left.length ? tx(`${left.length} steps to go`, `আর ${num(left.length)}টি ধাপ`) : tx("You're ready to sell", "আপনি বিক্রির জন্য প্রস্তুত")}
        sub={tx("Each step adds points. Finish them in any order; the score updates as you work.", "প্রতিটি ধাপে পয়েন্ট যোগ হয়। যেকোনো ক্রমে করুন; কাজ করলে স্কোর বাড়ে।")}
        actions={next && <Link href={next.href}><Button variant="lime">{tx("Next: ", "পরের: ")}{L(next.label)}<ArrowRight className="h-4 w-4" /></Button></Link>}
        art={
          <div className="flex items-center justify-center gap-6 lg:justify-end">
            <Ring value={r.score} size={150} stroke={12} color="#c8f169" track="rgba(255,255,255,0.1)">
              <div className="text-center"><p className="text-[40px] leading-none font-semibold tabular">{num(n)}</p><p className="mt-1 text-[11.5px] text-white/55">{tx("of 100", "১০০-এর মধ্যে")}</p></div>
            </Ring>
            <ul className="hidden space-y-1.5 sm:block">
              {READINESS.map((c, i) => (
                <motion.li key={c.key} initial={reduce ? false : { opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.05, ease: EASE }} className="flex items-center gap-2">
                  <span className={cn("h-1.5 rounded-full", r.done[c.key] ? "bg-lime-300" : "bg-white/15")} style={{ width: c.weight * 3 }} />
                  <span className={cn("text-[11px]", r.done[c.key] ? "text-white/70" : "text-white/40")}>+{num(c.weight)}</span>
                </motion.li>
              ))}
            </ul>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <Panel icon="list" tone="#c27a12" title={tx("Still to do", "বাকি আছে")} sub={tx("Tap a step to go where you finish it.", "যেখানে শেষ করবেন সেখানে যেতে ধাপে চাপুন।")}>
            {left.length === 0 ? <p className="text-[13.5px] text-ink-500">{tx("Every step is done.", "সব ধাপ শেষ।")}</p> : (
              <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {left.map((c, i) => (
                  <motion.li key={c.key} initial={reduce ? false : { opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06, duration: 0.45, ease: EASE }}>
                    <Link href={c.href} className={cn("group flex h-full items-center gap-3 rounded-2xl border p-3.5 transition hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-20px_rgba(16,48,42,0.5)]", i === 0 ? "border-brand-600/40 bg-brand-50/60" : "border-black/[0.07] bg-white")}>
                      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[13px] font-semibold", i === 0 ? "bg-night-900 text-lime-300" : "bg-[#eaf2ee] text-brand-700")}>+{num(c.weight)}</span>
                      <span className="min-w-0 flex-1 text-[13.5px] font-medium text-ink-900">{L(c.label)}</span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-ink-300 transition-transform group-hover:translate-x-1 group-hover:text-brand-700" />
                    </Link>
                  </motion.li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel icon="check" tone="#1d7340" title={tx("Done", "সম্পন্ন")} delay={0.05}>
            <ul className="flex flex-wrap gap-2">
              {done.map((c, i) => (
                <motion.li key={c.key} initial={reduce ? false : { opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.05, ease: EASE }} className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf2ee] py-1.5 pr-3 pl-1.5 text-[12.5px] text-ink-700">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white"><Check className="h-3 w-3" /></span>{L(c.label)}
                </motion.li>
              ))}
              {done.length === 0 && <li className="text-[13px] text-ink-500">{tx("Nothing yet. Start with the first step above.", "এখনো কিছু নয়। ওপরের প্রথম ধাপ দিয়ে শুরু করুন।")}</li>}
            </ul>
            <p className="mt-4 text-[12.5px] text-ink-500">{tx(`Core course progress: ${r.coursePct}%`, `মূল কোর্সের অগ্রগতি: ${num(r.coursePct)}%`)}</p>
          </Panel>
        </div>
        <div className="min-w-0 space-y-5">
          <Panel icon="list" tone="#c27a12" title={tx("Open tasks", "বাকি কাজ")} delay={0.08}>
            {tasks.length === 0 ? <p className="text-[13px] text-ink-500">{tx("All tasks done.", "সব কাজ শেষ।")}</p> : (
              <ul className="space-y-2.5">{tasks.map((t) => <li key={t.id} className="flex items-start gap-2.5 text-[13px]"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold-400" /><span className="flex-1 text-ink-800">{L(t.title)}</span><span className="shrink-0 text-[11.5px] text-ink-400">{date(t.due, "short")}</span></li>)}</ul>
            )}
          </Panel>
          <SimNotice>{tx("Criteria and weights are a working assumption for the DEMO. Approved assessment criteria are still pending (FR-ENT-003).", "মানদণ্ড ও ওজন ডেমোর জন্য কার্যকরী অনুমান। অনুমোদিত মূল্যায়ন মানদণ্ড এখনো অপেক্ষমাণ (FR-ENT-003)।")}</SimNotice>
        </div>
      </div>
    </div>
  );
}

const M_ICON: Record<string, typeof Flag> = { launch: Flag, listing: Store, order: ShoppingBag, revenue: BadgeCheck };

/** E-05 milestone evidence (FR-ENT-007): recorded from platform events, so they can feed sponsor reports. */
export function MilestonesPage() {
  const { tx, L, num, date } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  if (!user) return null;
  const ms = milestones(st, user.id);
  const got = ms.filter((m) => m.at).length;
  const firstOpen = ms.findIndex((m) => !m.at);
  return (
    <div className="mx-auto max-w-4xl">
      <EntHero
        eyebrow={tx("Milestones", "মাইলফলক")}
        title={got === ms.length ? tx("All four milestones reached", "চারটি মাইলফলকই অর্জিত") : tx(`${got} of ${ms.length} milestones reached`, `${num(ms.length)}টির মধ্যে ${num(got)}টি মাইলফলক অর্জিত`)}
        sub={tx("These are recorded from real platform events, never typed in. Sponsors see them as outcomes.", "এগুলো প্ল্যাটফর্মের প্রকৃত ঘটনা থেকে লিপিবদ্ধ, হাতে লেখা নয়। স্পনসররা এগুলো ফলাফল হিসেবে দেখেন।")}
        art={
          <div className="relative mx-auto max-w-[380px] py-4">
            <div className="absolute top-[30px] right-[10%] left-[10%] h-[3px] rounded-full bg-white/10" />
            <motion.div initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: Math.max(0, got - 1) / (ms.length - 1) }} transition={{ duration: 1.2, ease: EASE, delay: 0.3 }} style={{ transformOrigin: "left" }} className="absolute top-[30px] left-[10%] h-[3px] w-[80%] rounded-full bg-lime-300" />
            <ol className="relative grid grid-cols-4">
              {ms.map((m, i) => { const I = M_ICON[m.key] ?? Package; return (
                <li key={m.key} className="flex flex-col items-center text-center">
                  <motion.span initial={reduce ? false : { scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 + i * 0.2, duration: 0.45, ease: EASE }} className={cn("flex h-[30px] w-[30px] items-center justify-center rounded-full", m.at ? "bg-lime-300 text-night-900" : i === firstOpen ? "bg-night-900 text-lime-300 ring-2 ring-lime-300" : "bg-night-800 text-white/35 ring-1 ring-white/15")}><I className="h-4 w-4" /></motion.span>
                  <span className={cn("mt-2 text-[11px] leading-tight", m.at ? "text-white/80" : "text-white/40")}>{L(m.label)}</span>
                </li>); })}
            </ol>
          </div>
        }
      />
      <Panel>
        <ol className="relative">
          <span className="absolute top-3 bottom-3 left-[19px] w-[2px] bg-ink-100" aria-hidden />
          <motion.span initial={reduce ? false : { scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 1.2, ease: EASE }} style={{ transformOrigin: "top", height: `${(Math.max(0, (firstOpen === -1 ? ms.length : firstOpen) - 0.5) / ms.length) * 100}%` }} className="absolute top-3 left-[19px] w-[2px] bg-brand-600" aria-hidden />
          {ms.map((m, i) => { const I = M_ICON[m.key] ?? Package; const now = i === firstOpen; return (
            <motion.li key={m.key} initial={reduce ? false : { opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.12, duration: 0.5, ease: EASE }} className="relative flex gap-4 pb-6 last:pb-0">
              <span className={cn("relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full", m.at ? "bg-brand-600 text-white" : now ? "bg-white text-brand-700 ring-2 ring-brand-600" : "bg-white text-ink-300 ring-1 ring-ink-200")}><I className="h-[18px] w-[18px]" /></span>
              <div className={cn("min-w-0 flex-1 rounded-2xl border p-4", m.at ? "border-black/[0.06] bg-white" : now ? "border-dashed border-brand-600/50 bg-brand-50/40" : "border-dashed border-ink-200 bg-transparent")}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={cn("text-[15px] font-semibold", m.at ? "text-ink-900" : "text-ink-500")}>{L(m.label)}</p>
                  {m.at ? <span className="text-[12px] text-ink-500">{date(m.at, "long")}</span> : now ? <span className="rounded-full bg-night-900 px-2 py-0.5 text-[11px] font-medium text-lime-300">{tx("Next", "পরেরটি")}</span> : null}
                </div>
                {m.at ? <p className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-[#eaf2ee] px-2 py-1 text-[12px] text-ink-700"><Check className="h-3.5 w-3.5 shrink-0 text-brand-700" /><span className="truncate">{tx("Evidence", "প্রমাণ")}: {m.evidence ?? "—"}</span></p>
                  : <p className="mt-1 text-[12.5px] text-ink-500">{tx("Waiting for this event. It is recorded automatically.", "এই ঘটনার অপেক্ষায়। এটি নিজে থেকেই লিপিবদ্ধ হবে।")}</p>}
              </div>
            </motion.li>); })}
        </ol>
      </Panel>
    </div>
  );
}
