"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Plus } from "lucide-react";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { useFlag } from "@/hooks/use-flag";
import { useAssistant } from "@/hooks/use-assistant";
import { AI_EXAMPLES } from "@/services/assistant";
import { AiButtonLook, AiMark } from "@/components/shared/ai-mark";
import { Answer, Composer, Mine, Typing, useAiChat } from "@/components/academy/assistant-page";
import { useAiChats } from "@/hooks/use-ai-chats";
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

/** Learner home and learning dashboard: the assistant chat sits INSIDE this card (Boss, 08 Dec).
 *  Shows the last two exchanges; "Open full chat" continues the same conversation on /app/assistant. */
export function AiEntryCard({ className, context = "home" }: { className?: string; context?: string }) {
  const { tx, L } = useI18n();
  const reduce = useReducedMotion();
  const { chat, busy, send } = useAiChat(context);
  const setCurrent = useAiChats((s) => s.setCurrent);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const on = useLearnerAi();
  const recent = (chat?.msgs ?? []).slice(-4);
  const hidden = (chat?.msgs.length ?? 0) - recent.length;
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" }); }, [chat?.msgs.length, busy]);
  if (!on) return null;
  const go = (t: string) => { setQ(""); send(t); };
  return (
    <motion.section initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} aria-labelledby="ai-entry-h"
      className={cn("relative mb-5 overflow-hidden rounded-[22px] border border-brand-200 p-4 shadow-[0_12px_28px_-18px_rgba(16,48,42,0.25)] sm:p-6", className)}
      style={{ background: "radial-gradient(55% 70% at 8% 0%, #dff5e9 0%, rgba(223,245,233,0) 100%), radial-gradient(45% 60% at 95% 10%, #eefad0 0%, rgba(238,250,208,0) 100%), radial-gradient(60% 60% at 60% 110%, #d4f3e6 0%, rgba(212,243,230,0) 100%), #f7fbf8" }}>
      <div className="grid gap-5 lg:grid-cols-[0.85fr_1.4fr]">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-night-900 shadow-[0_0_0_4px_rgba(200,241,105,0.3)]"><AiMark dark className="h-6 w-6" /></span>
            <div className="min-w-0">
              <h2 id="ai-entry-h" className="text-[17px] leading-snug font-semibold text-ink-900">{tx("Stuck? Ask your learning assistant", "আটকে গেছেন? শেখার সহকারীকে জিজ্ঞেস করুন")}</h2>
              <p className="text-[12px] font-medium text-brand-700">{tx("Bangla or English · advice only", "বাংলা বা ইংরেজি · শুধু পরামর্শ")}</p>
            </div>
          </div>
          <p className="mt-3 text-[13.5px] leading-relaxed text-ink-600">{tx("Type your question right here. It explains lessons in simple words, gives local examples and breaks your tasks into steps. It never submits, publishes or pays for you.", "এখানেই প্রশ্ন লিখুন। এটি পাঠ সহজ ভাষায় বোঝায়, স্থানীয় উদাহরণ দেয় আর আপনার কাজকে ধাপে ভাগ করে দেয়। এটি কখনো আপনার হয়ে জমা, প্রকাশ বা পেমেন্ট করে না।")}</p>
          <Link href="/app/assistant" className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-brand-700 hover:underline">{chat ? tx("Open full chat", "পুরো চ্যাট খুলুন") : tx("See all your chats", "সব চ্যাট দেখুন")}<ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>

        <div className="min-w-0 rounded-[18px] border border-white bg-white/60 p-3 backdrop-blur sm:p-4">
          {!chat ? (
            <div>
              <p className="mb-2 text-[12px] font-semibold text-ink-500">{tx("Tap a question or type your own", "একটি প্রশ্নে চাপুন বা নিজে লিখুন")}</p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {AI_EXAMPLES.map((ex) => (
                  <li key={ex.key} className="min-w-0">
                    <button type="button" onClick={() => go(L(ex))} disabled={busy} className="group flex w-full items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-left text-[13px] text-ink-800 transition-colors hover:border-brand-300 hover:bg-brand-50">
                      <span className="min-w-0 flex-1">{L(ex)}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                {hidden > 0 ? <Link href="/app/assistant" className="text-[12px] font-medium text-brand-700 hover:underline">{tx("See earlier messages", "আগের বার্তা দেখুন")}</Link> : <span />}
                <button type="button" onClick={() => setCurrent(null)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-medium text-ink-500 hover:bg-white hover:text-ink-800"><Plus className="h-3.5 w-3.5" />{tx("New chat", "নতুন চ্যাট")}</button>
              </div>
              <div ref={box} className="scrollbar-thin max-h-[340px] space-y-4 overflow-y-auto pr-1" aria-live="polite">
                {recent.map((m) => <div key={m.id}>{m.who === "me" ? <Mine m={m} /> : <Answer m={m} chatId={chat.id} />}</div>)}
                {busy && <Typing />}
              </div>
            </div>
          )}
          <div className="mt-3"><Composer value={q} onChange={setQ} onSend={() => go(q)} busy={busy} /></div>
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

/** Desktop launcher, bottom-right on learner pages without the inline card (phones use the dock item). Opens the full chat page. */
export function AiLauncher() {
  const pathname = usePathname();
  const ok = useLearnerAi();
  const lesson = pathname.startsWith("/app/learn/") && pathname.split("/").length >= 5;
  const hasCard = pathname === "/app/start" || pathname === "/app/learn/dashboard";
  if (!ok || lesson || hasCard || pathname.startsWith("/app/assistant") || pathname.startsWith("/app/live/")) return null;
  return (
    <div className="fixed right-6 bottom-6 z-30 hidden lg:block">
      <Link href="/app/assistant"><AiButtonLook /></Link>
    </div>
  );
}
