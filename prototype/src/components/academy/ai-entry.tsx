"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { useFlag } from "@/hooks/use-flag";
import { useAssistant } from "@/hooks/use-assistant";
import { AiButtonLook } from "@/components/shared/ai-mark";
import { AiTutor } from "@/components/academy/ai-tutor";
import { Sheet } from "@/components/ui/dialog";

/** True when the learner-facing assistant should be shown to this person (ENT role, flag on). */
export function useLearnerAi() {
  const { role } = useSession();
  const on = useFlag("ai.assistant");
  return role === "ENT" && on;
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
  if (!ok || lesson || pathname.startsWith("/app/assistant") || pathname.startsWith("/app/live/")) return null;
  return (
    <div className="fixed right-6 bottom-6 z-30 hidden lg:block">
      <Link href="/app/assistant"><AiButtonLook /></Link>
    </div>
  );
}
