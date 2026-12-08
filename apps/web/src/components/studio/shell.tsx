"use client";
import { AiButton } from "@/components/shared/ai-mark";
import { useFlag } from "@/hooks/use-flag";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Check, Cloud, Lightbulb } from "lucide-react";
import { useApp } from "@/store";
import { apiActive } from "@/services/api";
import { isServerId, syncStudio } from "@/services/server-sync";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Sheet } from "@/components/ui/dialog";
import { SetupWizard } from "./setup-wizard";
import { AiPanel } from "./ai-panel";
import { cn } from "@/lib/utils";
import type { Offer, StudioWorkspace } from "@/data/types";

const TABS = [
  { href: "/app/studio", en: "Overview", bn: "সারসংক্ষেপ" },
  { href: "/app/studio/canvas", en: "Canvas", bn: "ক্যানভাস" },
  { href: "/app/studio/persona", en: "Persona", bn: "পারসোনা" },
  { href: "/app/studio/pricing", en: "Pricing", bn: "দাম" },
  { href: "/app/studio/templates", en: "Plan", bn: "পরিকল্পনা" },
  { href: "/app/studio/documents", en: "Documents", bn: "ডকুমেন্ট" },
  { href: "/app/studio/launch", en: "Launch", bn: "চালু" },
  { href: "/app/studio/feedback", en: "Feedback", bn: "মতামত" },
  { href: "/app/studio/publish", en: "Publish", bn: "প্রকাশ" },
];

export function SavedPill({ at, dark }: { at: string; dark?: boolean }) {
  const { tx, rel } = useI18n();
  return (
    <AnimatePresence mode="wait">
      <motion.span key={at} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={cn("inline-flex items-center gap-1 text-[12px]", dark ? "text-white/60" : "text-ink-500")} aria-live="polite">
        <Cloud className="h-3.5 w-3.5" /><Check className={cn("-ml-2 h-2.5 w-2.5", dark ? "text-lime-300" : "text-success-600")} />{tx("Saved", "সংরক্ষিত")} {rel(at)}
      </motion.span>
    </AnimatePresence>
  );
}

/** Business Studio frame: workspace header, section tabs, AI assistant drawer. Shows the setup wizard (B-01) when no workspace exists. */
export function StudioShell({ children, hideTabs }: { children: (ctx: { w: StudioWorkspace; offers: Offer[]; openAi: () => void; aiOn: boolean }) => React.ReactNode; hideTabs?: boolean }) {
  const { tx, L } = useI18n();
  const { user } = useSession();
  const pathname = usePathname();
  const studios = useApp((s) => s.studios);
  const allOffers = useApp((s) => s.offers);
  const [ai, setAi] = useState(false);
  const [studioReady, setStudioReady] = useState(false);
  useEffect(() => {
    void syncStudio().catch(() => undefined).finally(() => setStudioReady(true));
  }, []);
  const aiOn = useFlag("ai.assistant");
  if (!user) return null;
  // Server sign-in: only the server workspace counts; until the first load answers, show nothing rather than the wizard.
  const server = apiActive();
  if (server && !studioReady) return <div className="py-16 text-center text-[13px] text-ink-500">{tx("Loading your studio from the server...", "সার্ভার থেকে আপনার স্টুডিও আনা হচ্ছে...")}</div>;
  const w = studios.find((x) => x.ownerId === user.id && (!server || isServerId(x.id)));
  if (!w) return <SetupWizard />;
  const offers = allOffers.filter((o) => o.workspaceId === w.id);
  return (
    <div>
      {!hideTabs && (
        <div className="relative mb-5 overflow-hidden rounded-[22px] bg-night-900 text-white">
          <div className="spot-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
          <div className="relative flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-studio-600 text-white"><Lightbulb className="h-5 w-5" /></span>
              <div className="min-w-0"><p className="text-[12px] font-medium text-white/55">{tx("Business Studio", "বিজনেস স্টুডিও")}</p><p className="truncate text-[18px] font-semibold tracking-[-0.01em]">{w.businessName}</p></div>
            </div>
            <div className="flex items-center gap-3"><SavedPill at={w.savedAt} dark />{aiOn && <AiButton size="sm" onClick={() => setAi(true)} />}</div>
          </div>
          <nav aria-label={tx("Studio sections", "স্টুডিও অংশ")} className="relative mt-3 flex gap-1 overflow-x-auto px-3 pb-3 [scrollbar-width:none] sm:px-4">
            {TABS.map((t) => {
              const on = t.href === "/app/studio" ? pathname === t.href : pathname.startsWith(t.href);
              return (
                <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={cn("relative shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors", on ? "text-night-900" : "text-white/65 hover:text-white")}>
                  {on && <motion.span layoutId="studio-tab" className="absolute inset-0 rounded-full bg-lime-300" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                  <span className="relative">{L({ en: t.en, bn: t.bn })}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}
      <motion.div key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>{children({ w, offers, openAi: () => setAi(true), aiOn })}</motion.div>
      <Sheet open={ai && aiOn} onOpenChange={setAi} side="right" title={tx("AI assistant", "এআই সহকারী")} widthClass="w-[400px]"><AiPanel w={w} /></Sheet>
    </div>
  );
}
