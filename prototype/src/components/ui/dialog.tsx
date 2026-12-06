"use client";
import * as D from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Dialog({
  open, onOpenChange, title, description, children, footer, size = "md", closeLabel = "Close",
}: { open: boolean; onOpenChange: (v: boolean) => void; title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode; footer?: React.ReactNode; size?: "sm" | "md" | "lg" | "xl"; closeLabel?: string }) {
  const w = { sm: "max-w-[420px]", md: "max-w-[540px]", lg: "max-w-[720px]", xl: "max-w-[920px]" }[size];
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <D.Portal forceMount>
            <D.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-ink-900/35 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} />
            </D.Overlay>
            <D.Content asChild forceMount aria-describedby={description ? undefined : undefined}>
              <motion.div
                className={cn("fixed inset-x-3 bottom-3 z-50 mx-auto flex max-h-[calc(100dvh-24px)] flex-col overflow-hidden rounded-xl bg-surface shadow-overlay sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2", w)}
                initial={{ opacity: 0, y: 24, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              >
                <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                  <div className="min-w-0">
                    <D.Title className="text-[15.5px] font-semibold tracking-[-0.01em] text-ink-900">{title}</D.Title>
                    {description ? <D.Description className="mt-1 text-[13px] text-ink-500">{description}</D.Description> : <D.Description className="sr-only">{typeof title === "string" ? title : ""}</D.Description>}
                  </div>
                  <D.Close className="-mr-1 rounded-md p-1.5 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700" aria-label={closeLabel}>
                    <X className="h-4 w-4" />
                  </D.Close>
                </div>
                {children && <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-4">{children}</div>}
                {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-ink-50/50 px-5 py-3">{footer}</div>}
              </motion.div>
            </D.Content>
          </D.Portal>
        )}
      </AnimatePresence>
    </D.Root>
  );
}

export function Sheet({ open, onOpenChange, title, children, side = "left", footer, widthClass = "w-[300px]" }: { open: boolean; onOpenChange: (v: boolean) => void; title: string; children: React.ReactNode; side?: "left" | "right"; footer?: React.ReactNode; widthClass?: string }) {
  const x = side === "left" ? "-100%" : "100%";
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <D.Portal forceMount>
            <D.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-ink-900/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </D.Overlay>
            <D.Content asChild forceMount>
              <motion.div
                className={cn("fixed top-0 bottom-0 z-50 flex max-w-[88vw] flex-col bg-surface shadow-overlay", side === "left" ? "left-0" : "right-0", widthClass)}
                initial={{ x }}
                animate={{ x: 0 }}
                exit={{ x }}
                transition={{ type: "spring", stiffness: 380, damping: 38 }}
              >
                <D.Title className="sr-only">{title}</D.Title>
                <D.Description className="sr-only">{title}</D.Description>
                <div className="scrollbar-thin flex-1 overflow-y-auto">{children}</div>
                {footer}
              </motion.div>
            </D.Content>
          </D.Portal>
        )}
      </AnimatePresence>
    </D.Root>
  );
}
