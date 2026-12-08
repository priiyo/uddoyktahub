"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Megaphone, X } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";

const KEY = "uddoyktahub-dismissed-announcements";

/** Shows the newest active announcement for everyone or the current role (X-11). Dismissal is remembered in this browser. */
export function AnnouncementBar() {
  const { tx, L } = useI18n();
  const { role } = useSession();
  const list = useApp((s) => s.announcements);
  const [gone, setGone] = useState<string[] | null>(null);
  useEffect(() => { try { setGone(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { setGone([]); } }, []);
  if (gone === null) return null;
  const a = [...list].filter((x) => x.active && (x.audience === "all" || x.audience === role) && !gone.includes(x.id)).sort((x, y) => y.createdAt.localeCompare(x.createdAt))[0];
  const dismiss = (id: string) => { const next = [...gone, id]; setGone(next); localStorage.setItem(KEY, JSON.stringify(next)); };
  return (
    <AnimatePresence>
      {a && (
        <motion.div key={a.id} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-b border-brand-200 bg-brand-50" role="status">
          <div className="flex items-center gap-2.5 px-4 py-1.5 text-[12px] text-brand-900 sm:gap-3 sm:px-6 sm:py-2 sm:text-[13px] lg:px-8">
            <Megaphone className="h-3.5 w-3.5 shrink-0 text-brand-700 sm:h-4 sm:w-4" />
            <p className="min-w-0 flex-1"><b className="font-semibold">{L(a.title)}</b> <span className="hidden text-brand-800 sm:inline">{L(a.body)}</span></p>
            <button onClick={() => dismiss(a.id)} className="rounded p-1 text-brand-700 hover:bg-brand-100" aria-label={tx("Dismiss announcement", "ঘোষণা বন্ধ করুন")}><X className="h-4 w-4" /></button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
