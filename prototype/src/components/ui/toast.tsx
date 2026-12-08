"use client";
import { create } from "zustand";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Info, TriangleAlert, XCircle, X } from "lucide-react";
import { cn, uid } from "@/lib/utils";

type ToastT = { id: string; title: string; body?: string; tone: "success" | "error" | "info" | "warning"; demo?: boolean };
const useToasts = create<{ items: ToastT[]; push: (t: Omit<ToastT, "id">) => void; dismiss: (id: string) => void }>((set) => ({
  items: [],
  push: (t) => {
    const id = uid("t");
    set((s) => ({ items: [...s.items.slice(-3), { ...t, id }] }));
    setTimeout(() => set((s) => ({ items: s.items.filter((x) => x.id !== id) })), 4600);
  },
  dismiss: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
}));

export const toast = {
  success: (title: string, body?: string, demo?: boolean) => useToasts.getState().push({ title, body, tone: "success", demo }),
  error: (title: string, body?: string) => useToasts.getState().push({ title, body, tone: "error" }),
  info: (title: string, body?: string, demo?: boolean) => useToasts.getState().push({ title, body, tone: "info", demo }),
  warning: (title: string, body?: string) => useToasts.getState().push({ title, body, tone: "warning" }),
};

const icons = { success: CheckCircle2, error: XCircle, info: Info, warning: TriangleAlert };
const colors = { success: "text-success-600", error: "text-danger-600", info: "text-info-600", warning: "text-warning-600" };

export function Toaster() {
  const { items, dismiss } = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-[calc(var(--dock-space)+12px)] z-[70] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-5 sm:bottom-[calc(var(--dock-space)+20px)] sm:items-end">
      <AnimatePresence initial={false}>
        {items.map((t) => {
          const I = icons[t.tone];
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, transition: { duration: 0.16 } }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="pointer-events-auto flex w-full max-w-[380px] items-start gap-3 rounded-lg border border-line bg-surface p-3.5 shadow-overlay"
              role="status"
            >
              <I className={cn("mt-0.5 h-4.5 w-4.5 shrink-0", colors[t.tone])} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold text-ink-900">
                  {t.title}
                  {t.demo && <span className="ml-1.5 rounded bg-gold-100 px-1 py-px align-middle text-[10px] font-bold tracking-wide text-gold-700">DEMO</span>}
                </p>
                {t.body && <p className="mt-0.5 text-[12.5px] leading-snug text-ink-500">{t.body}</p>}
              </div>
              <button onClick={() => dismiss(t.id)} className="rounded p-0.5 text-ink-400 hover:text-ink-700" aria-label="Dismiss">
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
