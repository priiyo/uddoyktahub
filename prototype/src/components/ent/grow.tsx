"use client";
import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { CalendarCheck, Check, Languages, Search, Star, Sprout, ArrowRight } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { SimNotice, StatusTag } from "@/components/ui/demo";
import { PlaceholderPanel } from "@/components/shared/dashboard";
import { useNow } from "@/components/academy/catalogue-parts";
import { EntHero, Panel, FnFooter, EASE } from "@/components/ent/kit";
import { cn } from "@/lib/utils";

const HUES = ["#0f5c4d", "#3c4aa8", "#b04a1e", "#7a3670", "#1d7340", "#c27a12"];
const initials = (n: string) => n.split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase();

/** N-01 Mentor directory and my sessions. Mentorship is an SRS appendix feature with no FR (pending AP-05). */
export function MentorsPage() {
  const { tx, L, num, dec, dateTime } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  const now = useNow();
  const [q, setQ] = useState("");
  if (!user) return null;
  const list = st.mentors.filter((m) => m.userId !== user.id && (!q || (m.expertise.join(" ") + st.users.find((u) => u.id === m.userId)?.name).toLowerCase().includes(q.toLowerCase())));
  const mine = st.mentorRequests.filter((r) => r.menteeId === user.id).sort((a, b) => b.slot.localeCompare(a.slot));
  const next = now == null ? undefined : [...mine].filter((r) => r.status === "accepted" && new Date(r.slot).getTime() > now).sort((a, b) => a.slot.localeCompare(b.slot))[0];
  const nextMentor = next ? st.users.find((u) => u.id === st.mentors.find((m) => m.id === next.mentorId)?.userId) : undefined;
  const ms = next && now != null ? new Date(next.slot).getTime() - now : 0;
  const parts = [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60];
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2">{tx("Mentors and advisors", "মেন্টর ও উপদেষ্টা")} <StatusTag status="B" refs="AP-05" /></span>}
        title={tx("Learn from people who have done it", "যাঁরা করেছেন, তাঁদের কাছ থেকে শিখুন")}
        sub={
          <label className="mt-2 flex h-11 max-w-md items-center gap-3 rounded-xl bg-white px-3.5 text-ink-900 ring-2 ring-transparent focus-within:ring-lime-300">
            <Search className="h-4 w-4 shrink-0 text-ink-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Search by skill, e.g. pricing, VAT, branding", "দক্ষতা দিয়ে খুঁজুন, যেমন দাম, ভ্যাট, ব্র্যান্ডিং")} aria-label={tx("Search mentors", "মেন্টর খুঁজুন")} className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink-400" />
          </label>
        }
        art={next && nextMentor ? (
          <div className="card-bob ml-auto max-w-[380px] rounded-2xl border border-white/10 bg-white/[0.05] p-4">
            <p className="text-[11.5px] text-white/55">{tx("Your next session", "আপনার পরের সেশন")}</p>
            <p className="mt-1 truncate text-[15px] font-semibold">{next.topic}</p>
            <p className="text-[12px] text-white/60">{nextMentor.name} · {dateTime(next.slot)}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {parts.map((v, i) => <div key={i} className="rounded-xl bg-night-950/60 py-2 text-center"><p className="text-[22px] leading-none font-semibold text-lime-300 tabular">{num(v).padStart(2, "0")}</p><p className="mt-1 text-[10.5px] text-white/50">{[tx("days", "দিন"), tx("hours", "ঘণ্টা"), tx("min", "মিনিট")][i]}</p></div>)}
            </div>
          </div>
        ) : (
          <div className="hidden justify-end lg:flex">
            <div className="flex -space-x-3">{list.slice(0, 4).map((m, i) => { const u = st.users.find((x) => x.id === m.userId)!; return <motion.span key={m.id} initial={reduce ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.1, ease: EASE }} className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-night-900 text-[18px] font-semibold text-white" style={{ background: HUES[i % HUES.length] }}>{initials(u.name)}</motion.span>; })}</div>
          </div>
        )}
      />
      <SimNotice tone="info" className="mb-5">{tx("Mentorship appears only in the SRS appendix (no functional requirement). Shown as a working assumption pending AP-05. Sessions are free in the DEMO.", "মেন্টরশিপ শুধু SRS পরিশিষ্টে আছে (কোনো কার্যকরী চাহিদা নেই)। AP-05 পর্যন্ত কার্যকর অনুমান হিসেবে দেখানো। ডেমোতে সেশন ফ্রি।")}</SimNotice>
      <div className="grid gap-5 lg:grid-cols-[1fr_330px]">
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {list.map((m, i) => { const u = st.users.find((x) => x.id === m.userId)!; const hue = HUES[i % HUES.length]; return (
            <motion.div key={m.id} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, duration: 0.5, ease: EASE }} className="group flex min-w-0 flex-col overflow-hidden rounded-[20px] border border-black/[0.06] bg-white transition hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-24px_rgba(16,48,42,0.5)]">
              <div className="relative h-16" style={{ background: `linear-gradient(120deg, ${hue}, ${hue}cc)` }}>
                <span className="absolute -bottom-6 left-5 flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-white text-[16px] font-semibold text-white" style={{ background: hue }}>{initials(u.name)}</span>
                <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[12px] font-semibold text-ink-900"><Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />{dec(m.rating, 1)}</span>
              </div>
              <div className="flex flex-1 flex-col p-5 pt-8">
                <p className="font-semibold text-ink-900">{L({ en: u.name, bn: u.nameBn })}</p>
                <p className="text-[12px] text-ink-500">{tx(`${m.sessions} sessions`, `${num(m.sessions)}টি সেশন`)} · <Languages className="inline h-3.5 w-3.5" /> {m.languages.map((l) => (l === "bn" ? "বাংলা" : "English")).join(" · ")}</p>
                <p className="mt-2.5 flex-1 text-[13px] leading-relaxed text-ink-700">{L(m.bio)}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{m.expertise.map((e) => <span key={e} className="rounded-full px-2 py-0.5 text-[11.5px] font-medium" style={{ background: `${hue}12`, color: hue }}>{e}</span>)}</div>
                <Link href={`/app/mentors/${m.id}/book`} className="mt-4"><Button className="w-full" variant="secondary"><CalendarCheck className="h-4 w-4" />{tx("Book a session", "সেশন বুক করুন")}</Button></Link>
              </div>
            </motion.div>); })}
          {list.length === 0 && <p className="rounded-2xl border border-dashed border-ink-200 p-6 text-center text-[13px] text-ink-500 sm:col-span-2">{tx("No mentor matches that skill.", "এই দক্ষতায় কোনো মেন্টর নেই।")}</p>}
        </div>
        <Panel icon="cal" tone="#3c4aa8" title={tx("My sessions", "আমার সেশন")} className="h-fit">
          {mine.length === 0 ? <p className="text-[13px] text-ink-500">{tx("No sessions yet. Pick a mentor to book one.", "এখনো সেশন নেই। বুক করতে একজন মেন্টর বাছুন।")}</p> : (
            <ol className="relative space-y-4 pl-5">
              <span className="absolute top-1 bottom-1 left-[5px] w-px bg-ink-100" aria-hidden />
              {mine.map((r) => { const mu = st.users.find((u) => u.id === st.mentors.find((m) => m.id === r.mentorId)?.userId); return (
                <li key={r.id} className="relative">
                  <span className={cn("absolute top-1.5 -left-5 h-[11px] w-[11px] rounded-full ring-4 ring-white", r.status === "accepted" ? "bg-brand-600" : r.status === "completed" ? "bg-ink-300" : "bg-gold-400")} />
                  <div className="flex items-center justify-between gap-2"><b className="truncate text-[13.5px] font-semibold text-ink-900">{r.topic}</b><StatusBadge status={r.status} /></div>
                  <p className="text-[12px] text-ink-500">{mu?.name} · {dateTime(r.slot)}</p>
                  {r.notes && <p className="mt-1.5 rounded-lg bg-[#eaf2ee] px-2.5 py-1.5 text-[12px] text-ink-700">{r.notes}</p>}
                </li>); })}
            </ol>
          )}
        </Panel>
      </div>
    </div>
  );
}

/** D12 Incubation dashboard: every App F function is status C (UI only) pending AP-05. */
export function IncubationPage() {
  const { tx, L, num, date } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  const my = st.incubation.find((a) => a.userId === user?.id);
  const STAGES = ["submitted", "shortlisted", "accepted"] as const;
  const at = my ? (my.status === "draft" ? -1 : my.status === "rejected" ? -1 : STAGES.indexOf(my.status as (typeof STAGES)[number])) : -1;
  const d = my ? my.milestones.filter((m) => m.done).length : 0;
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold">D12</span>{tx("Incubation & Accelerator", "ইনকিউবেশন ও অ্যাক্সিলারেটর")} <StatusTag status="C" refs="AP-05" /></span>}
        title={my ? L(my.programme) : tx("Incubation programmes", "ইনকিউবেশন কর্মসূচি")}
        sub={my ? tx(`${d} of ${my.milestones.length} milestones done · readiness ${my.readinessScore}`, `${num(my.milestones.length)}টির মধ্যে ${num(d)}টি মাইলফলক শেষ · প্রস্তুতি ${num(my.readinessScore)}`) : tx("Applications, milestones and readiness for incubation programmes (UI prototype).", "ইনকিউবেশন কর্মসূচির আবেদন, মাইলফলক ও প্রস্তুতি (UI প্রোটোটাইপ)।")}
        actions={my && <Link href="/app/start/readiness"><Button variant="lime">{tx("Improve readiness", "প্রস্তুতি বাড়ান")}<ArrowRight className="h-4 w-4" /></Button></Link>}
        art={my && (
          <div className="relative mx-auto max-w-[380px] py-3">
            <div className="absolute top-[26px] right-[16%] left-[16%] h-[3px] rounded-full bg-white/10" />
            <motion.div initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: Math.max(0, at) / 2 }} transition={{ duration: 1, ease: EASE, delay: 0.3 }} style={{ transformOrigin: "left" }} className="absolute top-[26px] left-[16%] h-[3px] w-[68%] rounded-full bg-lime-300" />
            <ol className="relative grid grid-cols-3">
              {STAGES.map((sg, i) => (
                <li key={sg} className="flex flex-col items-center text-center">
                  <motion.span initial={reduce ? false : { scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 + i * 0.2, ease: EASE }} className={cn("flex h-[28px] w-[28px] items-center justify-center rounded-full text-[12px] font-semibold", i < at ? "bg-lime-300 text-night-900" : i === at ? "bg-night-900 text-lime-300 ring-2 ring-lime-300" : "bg-night-800 text-white/35 ring-1 ring-white/15")}>{i < at ? <Check className="h-4 w-4" /> : i + 1}</motion.span>
                  <span className={cn("mt-2 text-[11.5px]", i <= at ? "text-white/80" : "text-white/40")}>{[tx("Applied", "আবেদন"), tx("Shortlisted", "শর্টলিস্ট"), tx("Accepted", "গৃহীত")][i]}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        {my && (
          <Panel icon="flag" tone="#7a3670" title={tx("My programme milestones", "আমার কর্মসূচির মাইলফলক")}>
            <ul className="space-y-2.5">
              {my.milestones.map((m, i) => (
                <motion.li key={m.id} initial={reduce ? false : { opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07, ease: EASE }} className={cn("flex items-center gap-3 rounded-xl border p-3", m.done ? "border-black/[0.05] bg-[#eaf2ee]/60" : "border-black/[0.07] bg-white")}>
                  <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full", m.done ? "bg-brand-600 text-white" : "bg-white text-ink-400 ring-1 ring-ink-200")}>{m.done ? <Check className="h-4 w-4" /> : <Sprout className="h-3.5 w-3.5" />}</span>
                  <span className={cn("flex-1 text-[13.5px]", m.done ? "text-ink-500" : "font-medium text-ink-900")}>{L(m.title)}</span>
                  <span className="text-[11.5px] text-ink-400">{date(m.due, "short")}</span>
                </motion.li>
              ))}
            </ul>
          </Panel>
        )}
        <Panel icon="users" tone="#7a3670" title={tx("Applicants (sample)", "আবেদনকারী (নমুনা)")} delay={0.05} className={my ? "" : "lg:col-span-2"}>
          <ul className="space-y-3">{st.incubation.map((a, i) => { const u = st.users.find((x) => x.id === a.userId); const dn = a.milestones.filter((m) => m.done).length; const p = (dn / Math.max(1, a.milestones.length)) * 100; return (
            <li key={a.id} className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[13px] font-semibold text-white" style={{ background: HUES[i % HUES.length] }}>{initials(u?.name ?? "?")}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2"><p className="truncate text-[13.5px] font-semibold text-ink-900">{u ? L({ en: u.name, bn: u.nameBn }) : a.userId}</p><StatusBadge status={a.status} /></div>
                <p className="truncate text-[12px] text-ink-500">{L(a.programme)}</p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100"><motion.div initial={reduce ? false : { width: 0 }} whileInView={{ width: `${p}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE }} className="h-full rounded-full bg-brand-600" /></div>
                <p className="mt-1 text-[11.5px] text-ink-500">{tx(`${dn}/${a.milestones.length} milestones · readiness ${a.readinessScore}`, `${num(dn)}/${num(a.milestones.length)} মাইলফলক · প্রস্তুতি ${num(a.readinessScore)}`)}</p>
              </div>
            </li>); })}</ul>
        </Panel>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <PlaceholderPanel status="C" title={tx("Selection panels and scoring", "নির্বাচন প্যানেল ও স্কোরিং")} note={tx("Not defined in the SRS. Needs AP-05 and a programme policy.", "SRS-এ সংজ্ঞায়িত নয়। AP-05 ও কর্মসূচি নীতিমালা দরকার।")} />
        <PlaceholderPanel status="C" title={tx("Investor and funding links", "বিনিয়োগকারী ও অর্থায়ন সংযোগ")} note={tx("Finance Link appears only in the CP and App F. No lending or investment flows in the MVP (C-02).", "ফাইন্যান্স লিংক শুধু CP ও App F-এ আছে। এমভিপিতে ঋণ বা বিনিয়োগ প্রবাহ নেই (C-02)।")} />
      </div>
      <FnFooter id="D12" />
    </div>
  );
}
