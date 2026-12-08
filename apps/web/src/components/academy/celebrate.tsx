"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const COLORS = ["#0f5c4d", "#e8a33d", "#2563a8", "#16794a", "#6b4ab0", "#f3c77a"];

/** Short confetti burst. Respects reduced motion (shows a static tick ring only). */
export function Celebrate({ show, label }: { show: boolean; label?: string }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-live="polite">
          {!reduce &&
            Array.from({ length: 36 }).map((_, i) => {
              const a = (i / 36) * Math.PI * 2;
              const r = 140 + (i % 5) * 34;
              return (
                <motion.span
                  key={i}
                  className="absolute h-2.5 w-1.5 rounded-[2px]"
                  style={{ background: COLORS[i % COLORS.length] }}
                  initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 0.6 }}
                  animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r + 80, rotate: (i % 2 ? 1 : -1) * 260, opacity: 0, scale: 1 }}
                  transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1] }}
                />
              );
            })}
          <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 22 }} className="rounded-xl bg-ink-900/90 px-5 py-3 text-[14px] font-semibold text-white shadow-raised">
            {label}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
