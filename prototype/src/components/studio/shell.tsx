"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Check, Cloud, Lightbulb, Sparkles } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/dialog";
import { DemoBadge } from "@/components/ui/demo";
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

export function SavedPill({ at }: { at: string }) {
  const { tx, rel } = useI18n();
  return (
    <AnimatePresence mode="wait">
      <motion.span key={at} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-1 text-[12px] text-ink-500" aria-live="polite">
        <Cloud className="h-3.5 w-3.5" /><Check className="-ml-2 h-2.5 w-2.5 text-success-600" />{tx("Saved", "সংরক্ষিত")} {rel(at)}
      </motion.span>
    </AnimatePresence>
  );
}

/** Business Studio frame: workspace header, section tabs, AI assistant drawer. Shows the setup wizard (B-01) when no workspace exists. */
export function StudioShell({ children, hideTabs }: { children: (ctx: { w: StudioWorkspace; offers: Offer[] }) => React.ReactNode; hideTabs?: boolean }) {
  const { tx, L } = useI18n();
  const { user } = useSession();
  const pathname = usePathname();
  const studios = useApp((s) => s.studios);
  const allOffers = useApp((s) => s.offers);
  const [ai, setAi] = useState(false);
  if (!user) return null;
  const w = studios.find((x) => x.ownerId === user.id);
  if (!w) return <SetupWizard />;
  const offers = allOffers.filter((o) => o.workspaceId === w.id);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600 text-white shadow-card"><Lightbulb className="h-5 w-5" /></span>
          <div><p className="text-[12px] font-medium text-ink-500">{tx("Business Studio", "বিজনেস স্টুডিও")}</p><p className="text-[18px] font-semibold tracking-[-0.01em] text-ink-900">{w.businessName}</p></div>
        </div>
        <div className="flex items-center gap-3"><SavedPill at={w.savedAt} /><Button variant="secondary" onClick={() => setAi(true)}><Sparkles className="h-4 w-4 text-[#6b4ab0]" />{tx("AI assistant", "এআই সহকারী")}<DemoBadge label="DEMO" /></Button></div>
      </div>
      {!hideTabs && (
        <nav aria-label={tx("Studio sections", "স্টুডিও অংশ")} className="scrollbar-thin -mx-1 mb-6 flex gap-1 overflow-x-auto border-b border-line px-1">
          {TABS.map((t) => {
            const on = t.href === "/app/studio" ? pathname === t.href : pathname.startsWith(t.href);
            return (
              <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={cn("relative shrink-0 px-3 py-2.5 text-[13.5px] font-medium transition-colors", on ? "text-ink-900" : "text-ink-500 hover:text-ink-800")}>
                {L({ en: t.en, bn: t.bn })}
                {on && <motion.span layoutId="studio-tab" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand-600" />}
              </Link>
            );
          })}
        </nav>
      )}
      <motion.div key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>{children({ w, offers })}</motion.div>
      <Sheet open={ai} onOpenChange={setAi} side="right" title={tx("AI assistant", "এআই সহকারী")} widthClass="w-[400px]"><AiPanel w={w} /></Sheet>
    </div>
  );
}
