"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { useFlag } from "@/hooks/use-flag";
import { useAssistant } from "@/hooks/use-assistant";
import { AI_EXAMPLES } from "@/services/assistant";
import { AiButton, AiMark } from "@/components/shared/ai-mark";
import { AiTutor } from "@/components/academy/ai-tutor";
import { Sheet } from "@/components/ui/dialog";
import { EASE } from "@/components/ent/kit";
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
