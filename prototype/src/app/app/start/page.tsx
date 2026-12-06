"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CalendarClock, CheckCircle2, FileText, GraduationCap, Lightbulb, LineChart, Megaphone, Plus, Rocket, Store, Wallet } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession, useUserName } from "@/hooks/use-session";
import { DashHeader } from "@/components/shared/dashboard";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProgressRing, ProgressBar } from "@/components/ui/progress";
import { Checkbox, Input } from "@/components/ui/form";
import { Stagger, StaggerItem } from "@/components/shared/motion";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty";
import { toast } from "@/components/ui/toast";
import { readiness, milestones } from "@/services/ent";
import { audit } from "@/services/core";
import { cn, uid, daysFromNow } from "@/lib/utils";

const STAGES = [
  { key: "learn", icon: GraduationCap, color: "var(--color-stage-learn)", en: "Learn", bn: "শিখুন", href: "/app/learn" },
  { key: "build", icon: Lightbulb, color: "var(--color-stage-build)", en: "Build", bn: "গড়ুন", href: "/app/studio/dashboard" },
  { key: "launch", icon: Rocket, color: "var(--color-stage-launch)", en: "Launch", bn: "চালু করুন", href: "/app/studio/publish" },
  { key: "earn", icon: Wallet, color: "var(--color-stage-earn)", en: "Earn", bn: "আয় করুন", href: "/app/orders" },
  { key: "scale", icon: LineChart, color: "var(--color-stage-scale)", en: "Scale", bn: "বড় হোন", href: "/app/incubation/dashboard" },
];

function greeting(tx: (a: string, b: string) => string) {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Dhaka" }).format(new Date()));
  return h < 12 ? tx("Good morning", "শুভ সকাল") : h < 17 ? tx("Good afternoon", "শুভ অপরাহ্ন") : tx("Good evening", "শুভ সন্ধ্যা");
}

export default function EntrepreneurHome() {
  const { tx, L, num, date, dateTime, lang } = useI18n();
  const { user } = useSession();
  const state = useApp();
  const name = useUserName();
  const [newTask, setNewTask] = useState("");
  if (!user) return null;
  const r = readiness(state, user.id);
  const ms = milestones(state, user.id);
  const ws = state.studios.find((w) => w.ownerId === user.id);
  const myTasks = state.tasks.filter((t) => t.userId === user.id).sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due));
  const mentorReq = state.mentorRequests.filter((m) => m.menteeId === user.id && m.status !== "declined").sort((a, b) => a.slot.localeCompare(b.slot));
  const upcoming = mentorReq.find((m) => m.status === "accepted" && new Date(m.slot) > new Date());
  const ann = state.announcements.filter((a) => a.active && (a.audience === "all" || a.audience === "ENT"));
  const stageIdx = ms[3].at ? 3 : ms[1].at ? 2 : ws ? 1 : 0;
  const quote = state.quotes.find((q) => q.sellerId === user.id && q.status === "shortlisted");

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTask.trim()) return;
    state.add("tasks", { id: uid("tk"), userId: user!.id, title: { en: newTask.trim(), bn: newTask.trim() }, due: daysFromNow(7), done: false, source: "custom" });
    setNewTask("");
    toast.success(tx("Task added", "কাজ যোগ হয়েছে"));
  }

  return (
    <div>
      <DashHeader
        id="D06"
        title={`${greeting(tx)}, ${(lang === "bn" ? user.nameBn : user.name).split(" ")[0]}`}
        subtitle={tx("Here's where your business stands today and what to do next.", "আজ আপনার ব্যবসা কোথায় দাঁড়িয়ে এবং পরবর্তী করণীয়।")}
        actions={
          <>
            <Link href="/app/studio">
              <Button variant="secondary">
                <Lightbulb className="h-4 w-4" />
                {tx("Open Business Studio", "বিজনেস স্টুডিও খুলুন")}
              </Button>
            </Link>
            <Link href="/app/learn">
              <Button>
                {tx("Continue learning", "শেখা চালিয়ে যান")}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </>
        }
      />

      {/* Journey */}
      <Card className="mb-5 overflow-hidden">
        <div className="grid grid-cols-5">
          {STAGES.map((s, i) => {
            const state_ = i < stageIdx ? "done" : i === stageIdx ? "current" : "next";
            return (
              <Link key={s.key} href={s.href} className={cn("group relative flex flex-col gap-2 px-3 py-4 transition-colors hover:bg-ink-50/60 sm:px-5", i > 0 && "border-l border-line")}>
                <div className="flex items-center gap-2">
                  <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg transition-transform group-hover:scale-105", state_ === "next" ? "bg-ink-100 text-ink-400" : "text-white")} style={state_ !== "next" ? { background: s.color } : undefined}>
                    {state_ === "done" ? <CheckCircle2 className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
                  </span>
                  <span className="hidden text-[14px] font-semibold sm:block">{tx(s.en, s.bn)}</span>
                </div>
                <span className="text-[11.5px] text-ink-500">{state_ === "done" ? tx("Done", "সম্পন্ন") : state_ === "current" ? tx("You are here", "আপনি এখানে") : tx("Up next", "পরবর্তী")}</span>
                <div className="absolute inset-x-0 bottom-0 h-0.5">
                  <motion.div className="h-full" style={{ background: s.color }} initial={{ width: 0 }} animate={{ width: state_ === "done" ? "100%" : state_ === "current" ? "50%" : "0%" }} transition={{ delay: 0.2 + i * 0.12, duration: 0.6 }} />
                </div>
              </Link>
            );
          })}
        </div>
      </Card>

      <Stagger className="grid gap-5 lg:grid-cols-3">
        {/* Readiness */}
        <StaggerItem>
          <Card className="h-full">
            <CardHeader title={tx("Business readiness", "ব্যবসায়িক প্রস্তুতি")} subtitle={tx("Score from configurable criteria (FR-ENT-003)", "কনফিগারযোগ্য মানদণ্ডের স্কোর (FR-ENT-003)")} />
            <CardBody>
              <div className="flex items-center gap-5">
                <ProgressRing value={r.score} size={104} stroke={9}>
                  <div className="text-center">
                    <p className="text-[24px] leading-none font-semibold tabular">{num(r.score)}</p>
                    <p className="text-[11px] text-ink-500">/ {num(100)}</p>
                  </div>
                </ProgressRing>
                <div className="space-y-1.5 text-[13px]">
                  <p className="font-medium text-ink-800">{r.score >= 75 ? tx("Ready to scale", "বড় হওয়ার জন্য প্রস্তুত") : r.score >= 50 ? tx("Launch-ready soon", "শীঘ্রই চালুর জন্য প্রস্তুত") : tx("Building foundations", "ভিত্তি গড়ছেন")}</p>
                  <p className="text-ink-500">{tx(`${Object.values(r.done).filter(Boolean).length} of 8 criteria met`, `৮টির মধ্যে ${num(Object.values(r.done).filter(Boolean).length)}টি মানদণ্ড পূরণ`)}</p>
                  <Link href="/app/start/readiness" className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline">
                    {tx("See action plan", "কর্মপরিকল্পনা দেখুন")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </CardBody>
          </Card>
        </StaggerItem>

        {/* Business profile */}
        <StaggerItem>
          <Card className="h-full">
            <CardHeader title={tx("Business profile", "ব্যবসার প্রোফাইল")} action={<Link href="/app/studio"><Button size="xs" variant="ghost">{tx("Edit", "সম্পাদনা")}</Button></Link>} />
            <CardBody>
              {ws ? (
                <div className="space-y-3">
                  <div>
                    <p className="text-[16px] font-semibold">{ws.businessName}</p>
                    <p className="text-[12.5px] text-ink-500">{ws.setupData.sector === "craft" ? tx("Handicrafts & textiles", "হস্তশিল্প ও বস্ত্র") : ws.sector} · {ws.district}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-md bg-ink-50 py-2.5">
                      <p className="text-[15px] font-semibold capitalize">{ws.stage === "launch" ? tx("Launch", "চালু") : ws.stage === "growth" ? tx("Growth", "প্রবৃদ্ধি") : ws.stage === "validation" ? tx("Validation", "যাচাই") : tx("Idea", "ধারণা")}</p>
                      <p className="text-[11px] text-ink-500">{tx("Stage", "পর্যায়")}</p>
                    </div>
                    <div className="rounded-md bg-ink-50 py-2.5">
                      <p className="text-[15px] font-semibold tabular">{num(ws.documents.length)}</p>
                      <p className="text-[11px] text-ink-500">{tx("Documents", "ডকুমেন্ট")}</p>
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-[12.5px]">
                      <span className="flex items-center gap-1 text-ink-600"><FileText className="h-3.5 w-3.5" />{tx("Business plan", "ব্যবসায়িক পরিকল্পনা")}</span>
                      <span className="font-medium tabular">{num(r.planDone)}/{num(r.planTotal)}</span>
                    </div>
                    <ProgressBar value={r.planTotal ? (r.planDone / r.planTotal) * 100 : 0} size="sm" />
                  </div>
                </div>
              ) : (
                <EmptyState compact kind="growth" title={tx("No business profile yet", "এখনো ব্যবসার প্রোফাইল নেই")} action={<Link href="/app/studio"><Button size="sm">{tx("Start in Business Studio", "বিজনেস স্টুডিওতে শুরু করুন")}</Button></Link>} />
              )}
            </CardBody>
          </Card>
        </StaggerItem>

        {/* Mentor */}
        <StaggerItem>
          <Card className="h-full">
            <CardHeader title={tx("Mentor access", "মেন্টর সহায়তা")} action={<Link href="/app/mentors"><Button size="xs" variant="ghost">{tx("Find mentors", "মেন্টর খুঁজুন")}</Button></Link>} />
            <CardBody>
              {upcoming ? (
                (() => {
                  const m = state.mentors.find((x) => x.id === upcoming.mentorId)!;
                  const mu = state.users.find((u) => u.id === m.userId)!;
                  return (
                    <div className="rounded-lg border border-brand-100 bg-brand-50/50 p-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={mu.name} hue={mu.avatarHue} size={40} />
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold">{name(mu.id)}</p>
                          <p className="truncate text-[12px] text-ink-500">{upcoming.topic}</p>
                        </div>
                      </div>
                      <p className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-brand-700">
                        <CalendarClock className="h-4 w-4" />
                        {dateTime(upcoming.slot)}
                      </p>
                    </div>
                  );
                })()
              ) : (
                <p className="text-[13px] text-ink-500">{tx("No upcoming sessions.", "আসন্ন কোনো সেশন নেই।")}</p>
              )}
              <ul className="mt-3 space-y-2">
                {mentorReq.filter((m) => m !== upcoming).slice(0, 2).map((m) => (
                  <li key={m.id} className="flex items-center justify-between text-[12.5px]">
                    <span className="truncate text-ink-600">{m.topic}</span>
                    <span className="shrink-0 text-ink-400">{m.status === "completed" ? tx("Completed", "সম্পন্ন") : tx("Requested", "অনুরোধকৃত")}</span>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </StaggerItem>

        {/* Tasks */}
        <StaggerItem className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader title={tx("Your action plan", "আপনার কর্মপরিকল্পনা")} subtitle={tx("Personalised tasks with due dates (FR-ENT-004)", "নির্ধারিত তারিখসহ ব্যক্তিগত কাজ (FR-ENT-004)")} />
            <CardBody className="pb-3">
              <ul className="divide-y divide-line">
                <AnimatePresence initial={false}>
                  {myTasks.map((t) => {
                    const overdue = !t.done && new Date(t.due) < new Date();
                    return (
                      <motion.li key={t.id} layout initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-3 py-2.5">
                        <Checkbox
                          checked={t.done}
                          onChange={(v) => {
                            state.patch("tasks", t.id, { done: v });
                            audit(v ? "task.complete" : "task.reopen", "task", t.id);
                            if (v) toast.success(tx("Nice work!", "দারুণ!"), L(t.title));
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <p className={cn("text-[13.5px] transition-colors", t.done ? "text-ink-400 line-through" : "text-ink-900")}>{L(t.title)}</p>
                          <p className={cn("text-[11.5px]", overdue ? "text-danger-600" : "text-ink-400")}>
                            {overdue ? tx("Overdue · ", "মেয়াদোত্তীর্ণ · ") : tx("Due ", "নির্ধারিত ")}
                            {date(t.due, "short")}
                            {t.source === "mentor" && tx(" · from mentor", " · মেন্টরের কাছ থেকে")}
                          </p>
                        </div>
                        {t.href && !t.done && (
                          <Link href={t.href}>
                            <Button size="xs" variant="ghost">
                              {tx("Open", "খুলুন")}
                              <ArrowRight className="h-3 w-3" />
                            </Button>
                          </Link>
                        )}
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
              <form onSubmit={addTask} className="mt-2 flex gap-2">
                <Input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder={tx("Add your own task…", "নিজের কাজ যোগ করুন…")} aria-label={tx("New task", "নতুন কাজ")} className="h-8.5" />
                <Button type="submit" size="sm" variant="secondary" disabled={!newTask.trim()}>
                  <Plus className="h-3.5 w-3.5" />
                  {tx("Add", "যোগ")}
                </Button>
              </form>
            </CardBody>
          </Card>
        </StaggerItem>

        {/* Milestones + highlights */}
        <StaggerItem>
          <Card className="h-full">
            <CardHeader title={tx("Milestones", "মাইলফলক")} action={<Link href="/app/milestones"><Button size="xs" variant="ghost">{tx("All", "সব")}</Button></Link>} />
            <CardBody>
              <ul className="space-y-3">
                {ms.map((m, i) => (
                  <motion.li key={m.key} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.07 }} className="flex items-start gap-3">
                    <span className={cn("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full", m.at ? "bg-success-50 text-success-600" : "bg-ink-100 text-ink-300")}>
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className={cn("text-[13.5px] font-medium", !m.at && "text-ink-400")}>{L(m.label)}</p>
                      <p className="truncate text-[11.5px] text-ink-400">{m.at ? `${date(m.at)} · ${m.evidence ?? ""}` : tx("Not yet", "এখনো নয়")}</p>
                    </div>
                  </motion.li>
                ))}
              </ul>
              {quote && (
                <Link href="/app/sell/rfqs" className="mt-4 flex items-center gap-3 rounded-lg border border-gold-200 bg-gold-50 p-3 transition-colors hover:bg-gold-100/60">
                  <Store className="h-4 w-4 shrink-0 text-gold-600" />
                  <span className="text-[12.5px] text-gold-700">{tx("Your RFQ quote was shortlisted. Switch to your Seller workspace to follow up.", "আপনার আরএফকিউ কোটেশন শর্টলিস্ট হয়েছে। ফলো-আপের জন্য বিক্রেতা ওয়ার্কস্পেসে যান।")}</span>
                </Link>
              )}
            </CardBody>
          </Card>
        </StaggerItem>
      </Stagger>

      {ann.length > 0 && (
        <div className="mt-5 space-y-2">
          {ann.map((a) => (
            <div key={a.id} className="flex items-start gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-[13px]">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <div>
                <span className="font-semibold">{L(a.title)}</span> <span className="text-ink-500">{L(a.body)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
