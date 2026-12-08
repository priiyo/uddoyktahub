"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, BookOpenText, Lightbulb, ListChecks, MapPin, ShieldCheck, Ban, Lock } from "lucide-react";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { useFlag } from "@/hooks/use-flag";
import { useAssistant } from "@/hooks/use-assistant";
import { AI_EXAMPLES } from "@/services/assistant";
import { AiButton, AiMark } from "@/components/shared/ai-mark";
import { AiTutor } from "@/components/academy/ai-tutor";
import { Sheet } from "@/components/ui/dialog";
import { EASE, EntHero, Panel } from "@/components/ent/kit";
import { cn } from "@/lib/utils";

/** True when the learner-facing assistant should be shown to this person (ENT role, flag on). */
export function useLearnerAi() {
  const { role } = useSession();
  const on = useFlag("ai.assistant");
  return role === "ENT" && on;
}

/** Up-front entry on learner home and learning dashboard: what it is in one line, example questions, one clear button. */
export function AiEntryCard({ className, context = "home" }: { className?: string; context?: string }) {
  const { tx, L } = useI18n();
  const show = useAssistant((s) => s.show);
  const reduce = useReducedMotion();
  if (!useLearnerAi()) return null;
  return (
    <motion.section initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} aria-labelledby="ai-entry-h"
      className={cn("relative mb-5 overflow-hidden rounded-[20px] border border-brand-200 bg-[linear-gradient(120deg,#eef8f2,#ffffff_60%)] p-5 shadow-[0_12px_28px_-18px_rgba(16,48,42,0.25)] sm:p-6", className)}>
      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-night-900 shadow-[0_0_0_4px_rgba(200,241,105,0.25)]"><AiMark dark className="h-6 w-6" /></span>
            <div className="min-w-0">
              <h2 id="ai-entry-h" className="text-[17px] leading-snug font-semibold text-ink-900">{tx("Stuck? Ask your learning assistant", "আটকে গেছেন? শেখার সহকারীকে জিজ্ঞেস করুন")}</h2>
              <p className="text-[12px] font-medium text-brand-700">{tx("Bangla or English · advice only", "বাংলা বা ইংরেজি · শুধু পরামর্শ")}</p>
            </div>
          </div>
          <p className="mt-3 max-w-lg text-[13.5px] leading-relaxed text-ink-600">{tx("It explains lessons in simple words, gives local examples and breaks your tasks into steps. It gives advice only: it never submits, publishes or pays for you.", "এটি পাঠ সহজ ভাষায় বোঝায়, স্থানীয় উদাহরণ দেয় আর আপনার কাজকে ধাপে ভাগ করে দেয়। এটি শুধু পরামর্শ দেয়: কখনো আপনার হয়ে জমা, প্রকাশ বা পেমেন্ট করে না।")}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <AiButton onClick={() => show({ context })} />
            <Link href="/app/assistant" className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-700 hover:underline">{tx("How it works", "কীভাবে কাজ করে")}<ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
        </div>
        <div className="min-w-0">
          <p className="mb-2 text-[12px] font-semibold text-ink-500">{tx("Tap a question to try it", "চেষ্টা করতে একটি প্রশ্নে চাপুন")}</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {AI_EXAMPLES.map((ex) => (
              <li key={ex.key} className="min-w-0">
                <button type="button" onClick={() => show({ seed: L(ex), context })} className="group flex w-full items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-left text-[13px] text-ink-800 transition-colors hover:border-brand-300 hover:bg-brand-50">
                  <span className="min-w-0 flex-1">“{L(ex)}”</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </motion.section>
  );
}

/** One side panel for the whole workspace, opened from cards, lesson header or the desktop launcher. */
export function AssistantSheet() {
  const { tx } = useI18n();
  const { open, seed, context, close } = useAssistant();
  const on = useFlag("ai.assistant");
  if (!on) return null;
  return (
    <Sheet open={open} onOpenChange={(v) => !v && close()} side="right" title={tx("Learning assistant", "শেখার সহকারী")} widthClass="w-[min(400px,100vw)]">
      <div className="h-[calc(100dvh-56px)]"><AiTutor key={seed ?? "none"} context={context} seed={seed} /></div>
    </Sheet>
  );
}

/** Desktop launcher, bottom-right on learner pages (phones use the dock item instead). */
export function AiLauncher() {
  const pathname = usePathname();
  const show = useAssistant((s) => s.show);
  const open = useAssistant((s) => s.open);
  const ok = useLearnerAi();
  // Lesson pages already carry "Ask about this lesson" in the header.
  const lesson = pathname.startsWith("/app/learn/") && pathname.split("/").length >= 5;
  if (!ok || open || lesson || pathname.startsWith("/app/assistant") || pathname.startsWith("/app/live/")) return null;
  return (
    <div className="fixed right-6 bottom-6 z-30 hidden lg:block">
      <AiButton onClick={() => show({ context: pathname })} />
    </div>
  );
}

/** Full assistant page (/app/assistant): plain explanation, limits, and the chat. */
export function AssistantPage() {
  const { tx } = useI18n();
  const can = [
    { i: BookOpenText, t: tx("Explain a lesson", "পাঠ বুঝিয়ে দেওয়া"), d: tx("Say it again in simpler words, in Bangla or English.", "আরও সহজ ভাষায়, বাংলা বা ইংরেজিতে আবার বলা।") },
    { i: MapPin, t: tx("Give local examples", "স্থানীয় উদাহরণ"), d: tx("Show how an idea works for a shop or service near you.", "আপনার আশেপাশের দোকান বা সেবায় ধারণাটা কীভাবে খাটে।") },
    { i: ListChecks, t: tx("Guide your tasks", "কাজের দিকনির্দেশনা"), d: tx("Break an assignment or next step into small steps.", "অ্যাসাইনমেন্ট বা পরের কাজকে ছোট ধাপে ভাগ করা।") },
    { i: Lightbulb, t: tx("Help with business wording", "ব্যবসার লেখায় সাহায্য"), d: tx("Draft descriptions inside Business Studio and offers. You edit before saving.", "বিজনেস স্টুডিও ও অফারে বর্ণনার খসড়া। সেভের আগে আপনি সম্পাদনা করবেন।") },
  ];
  const wont = [
    { i: Ban, t: tx("Never acts for you", "আপনার হয়ে কিছু করে না"), d: tx("It cannot submit work, publish listings, accept quotes or make payments.", "এটি কাজ জমা, লিস্টিং প্রকাশ, কোটেশন গ্রহণ বা পেমেন্ট করতে পারে না।") },
    { i: ShieldCheck, t: tx("Can be wrong", "ভুল হতে পারে"), d: tx("Answers are advice. Check with your trainer or mentor when it matters.", "উত্তর শুধু পরামর্শ। জরুরি হলে প্রশিক্ষক বা মেন্টরের সঙ্গে মিলিয়ে নিন।") },
    { i: Lock, t: tx("Keep private data out", "ব্যক্তিগত তথ্য দেবেন না"), d: tx("Don't type phone, NID or bank numbers. Long numbers are hidden automatically.", "ফোন, এনআইডি বা ব্যাংক নম্বর লিখবেন না। লম্বা নম্বর নিজে থেকেই লুকানো হয়।") },
  ];
  return (
    <div>
      <EntHero
        eyebrow={<>{tx("Learning assistant", "শেখার সহকারী")} · <span className="text-lime-300">{tx("advice only", "শুধু পরামর্শ")}</span></>}
        title={tx("Ask anything about your learning", "আপনার শেখা নিয়ে যেকোনো প্রশ্ন করুন")}
        sub={tx("A helper that explains lessons in simple words and suggests next steps. Type a question below, or tap an example.", "একজন সাহায্যকারী যে পাঠ সহজ ভাষায় বোঝায় আর পরের ধাপ বলে দেয়। নিচে প্রশ্ন লিখুন, বা একটি উদাহরণে চাপুন।")}
        art={<HeroChat />}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.45fr_1fr]">
        <section className="min-w-0 overflow-hidden rounded-[20px] border border-black/[0.05] bg-surface shadow-[0_1px_2px_rgba(16,48,42,0.04),0_12px_28px_-16px_rgba(16,48,42,0.14)]">
          <div className="h-[680px] max-h-[80dvh]"><AiTutor context="assistant-page" tall /></div>
        </section>
        <div className="min-w-0 space-y-5">
          <Panel icon="check" tone="#0f5c4d" title={tx("What it can help with", "যেসব কাজে সাহায্য করে")}>
            <ul className="space-y-3">{can.map((x) => <Row key={x.t} {...x} tone="text-brand-700 bg-brand-50" />)}</ul>
          </Panel>
          <Panel delay={0.06} icon="flag" tone="#b04a1e" title={tx("What it will not do", "যা করবে না")}>
            <ul className="space-y-3">{wont.map((x) => <Row key={x.t} {...x} tone="text-[#b04a1e] bg-[#b04a1e]/10" />)}</ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Row({ i: I, t, d, tone }: { i: React.ComponentType<{ className?: string }>; t: string; d: string; tone: string }) {
  return (
    <li className="flex gap-3">
      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl", tone)}><I className="h-4 w-4" /></span>
      <span className="min-w-0"><span className="block text-[13.5px] font-semibold text-ink-900">{t}</span><span className="block text-[12.5px] leading-relaxed text-ink-600">{d}</span></span>
    </li>
  );
}

/** Small sample exchange in the hero so people see what a conversation looks like. */
function HeroChat() {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const a = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.5, ease: EASE } });
  return (
    <div className="mx-auto hidden max-w-sm space-y-2.5 md:block" aria-hidden>
      <motion.div {...a(0.2)} className="ml-10 rounded-2xl rounded-br-sm bg-lime-300 px-3.5 py-2.5 text-[13px] font-medium text-night-900">{tx("What does “profit margin” mean?", "“প্রফিট মার্জিন” মানে কী?")}</motion.div>
      <motion.div {...a(0.7)} className="mr-6 rounded-2xl rounded-bl-sm border border-white/10 bg-white/[0.07] px-3.5 py-2.5 text-[13px] leading-relaxed text-white/85">
        <span className="mb-1 flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-lime-300"><AiMark dark className="h-3.5 w-3.5" />{tx("AI · ADVICE ONLY", "এআই · শুধু পরামর্শ")}</span>
        {tx("It's what you keep after costs. Sell a cushion cover for ৳500 that costs ৳350 to make, and your margin is ৳150.", "খরচ বাদে যা থাকে। ৳৩৫০ খরচের একটি কুশন কভার ৳৫০০-এ বিক্রি করলে মার্জিন ৳১৫০।")}
      </motion.div>
      <p className="text-center text-[11px] text-white/45">{tx("Sample conversation", "নমুনা কথোপকথন")}</p>
    </div>
  );
}
