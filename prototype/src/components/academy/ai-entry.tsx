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
import { AiButtonLook } from "@/components/shared/ai-mark";
import { Answer, Composer, Mine, Orb, Typing, useAiChat } from "@/components/academy/assistant-page";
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
  const { tx, L, lang } = useI18n();
  const { user } = useSession();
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
  const first = ((lang === "bn" ? user?.nameBn : user?.name) || user?.name || "").split(" ")[0];
  return (
    <motion.section initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} aria-label={tx("Learning assistant", "শেখার সহকারী")}
      className={cn("relative mb-5 overflow-hidden rounded-[24px] border border-brand-200 px-4 pt-4 pb-5 shadow-[0_12px_28px_-18px_rgba(16,48,42,0.25)] sm:px-6 sm:pt-5 sm:pb-6", className)}
      style={{ background: "radial-gradient(55% 70% at 8% 0%, #dff5e9 0%, rgba(223,245,233,0) 100%), radial-gradient(45% 60% at 95% 10%, #eefad0 0%, rgba(238,250,208,0) 100%), radial-gradient(60% 60% at 60% 110%, #d4f3e6 0%, rgba(212,243,230,0) 100%), #f7fbf8" }}>
      <div className="absolute top-3 right-3 flex items-center gap-1 sm:top-4 sm:right-4">
        {chat && <button type="button" onClick={() => setCurrent(null)} className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1.5 text-[12px] font-medium text-ink-600 hover:bg-white hover:text-ink-900"><Plus className="h-3.5 w-3.5" />{tx("New chat", "নতুন চ্যাট")}</button>}
        <Link href="/app/assistant" className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1.5 text-[12px] font-medium text-brand-700 hover:bg-white">{chat ? tx("Full chat", "পুরো চ্যাট") : tx("All chats", "সব চ্যাট")}<ArrowRight className="h-3.5 w-3.5" /></Link>
      </div>

      <div className="mx-auto max-w-[720px]">
        {!chat ? (
          <div className="flex flex-col items-center pt-6 text-center sm:pt-2">
            <Orb size={56} />
            <p className="mt-3 text-[13.5px] text-ink-500">{tx(`Hey ${first}`, `হ্যালো ${first}`)}</p>
            <h2 className="mt-0.5 text-[19px] leading-snug font-semibold text-ink-900 sm:text-[22px]">{tx("Stuck on something? Ask me.", "কোথাও আটকে গেছেন? আমাকে জিজ্ঞেস করুন।")}</h2>
          </div>
        ) : (
          <div ref={box} className="scrollbar-thin mt-9 max-h-[340px] space-y-4 overflow-y-auto pr-1 sm:mt-8" aria-live="polite">
            {hidden > 0 && <Link href="/app/assistant" className="block text-center text-[12px] font-medium text-brand-700 hover:underline">{tx("See earlier messages", "আগের বার্তা দেখুন")}</Link>}
            {recent.map((m) => <div key={m.id}>{m.who === "me" ? <Mine m={m} /> : <Answer m={m} chatId={chat.id} />}</div>)}
            {busy && <Typing />}
          </div>
        )}
        <div className="mt-4"><Composer value={q} onChange={setQ} onSend={() => go(q)} busy={busy} /></div>
        {!chat && (
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {AI_EXAMPLES.map((ex) => (
              <button key={ex.key} type="button" onClick={() => go(L(ex))} disabled={busy} className="rounded-full border border-white bg-white/75 px-3.5 py-2 text-[12.5px] text-ink-700 shadow-[0_6px_16px_-14px_rgba(16,48,42,0.6)] transition-colors hover:border-brand-200 hover:bg-white hover:text-ink-900">{L(ex)}</button>
            ))}
          </div>
        )}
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
