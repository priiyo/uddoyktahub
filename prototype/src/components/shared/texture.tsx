"use client";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/** Fades and lifts its children in once when scrolled into view. Static when reduced motion is on. */
export function Reveal({ children, className, delay = 0, as = "div" }: { children: React.ReactNode; className?: string; delay?: number; as?: "div" | "li" }) {
  const reduce = useReducedMotion();
  const C = as === "li" ? motion.li : motion.div;
  if (reduce) return as === "li" ? <li className={className}>{children}</li> : <div className={className}>{children}</div>;
  return (
    <C initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -60px 0px" }} transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }} className={cn("min-w-0", className)}>
      {children}
    </C>
  );
}

/** Soft teal and gold light that drifts slowly behind a hero. Decorative. */
export function HeroLight({ dark }: { dark?: boolean }) {
  return <div className={cn("hero-light", dark && "hero-light-dark")} aria-hidden />;
}

/** Fine kantha running-stitch curves for the hero background. */
export function StitchField({ className, gold }: { className?: string; gold?: boolean }) {
  return (
    <svg className={cn("pointer-events-none absolute inset-0 -z-10 h-full w-full", className)} viewBox="0 0 1200 600" preserveAspectRatio="none" aria-hidden>
      <path className="stitch-run" d="M-20 470 C 220 400, 380 560, 640 480 S 1020 360, 1230 430" fill="none" stroke={gold ? "var(--color-gold-300)" : "var(--color-brand-600)"} strokeWidth="1.2" strokeDasharray="7 11" strokeLinecap="round" opacity={gold ? 0.28 : 0.22} />
      <path className="stitch-run" d="M-20 520 C 260 460, 420 610, 700 530 S 1060 420, 1230 490" fill="none" stroke={gold ? "var(--color-gold-200)" : "var(--color-gold-400)"} strokeWidth="1.2" strokeDasharray="4 12" strokeLinecap="round" opacity={gold ? 0.22 : 0.35} />
    </svg>
  );
}

/** A section divider drawn as one line of running stitch with a small diamond in the middle. */
export function StitchDivider({ className }: { className?: string }) {
  return (
    <div className={cn("mx-auto flex max-w-[1240px] items-center gap-3 px-4 sm:px-6", className)} aria-hidden>
      <svg className="h-2 flex-1" preserveAspectRatio="none" viewBox="0 0 600 8"><path className="stitch-run" d="M0 4 H600" stroke="var(--color-brand-600)" strokeWidth="1.2" strokeDasharray="6 9" strokeLinecap="round" opacity="0.3" /></svg>
      <svg className="h-3 w-3 shrink-0" viewBox="0 0 12 12"><rect x="3" y="3" width="6" height="6" transform="rotate(45 6 6)" fill="var(--color-gold-400)" opacity="0.7" /></svg>
      <svg className="h-2 flex-1" preserveAspectRatio="none" viewBox="0 0 600 8"><path className="stitch-run" d="M0 4 H600" stroke="var(--color-brand-600)" strokeWidth="1.2" strokeDasharray="6 9" strokeLinecap="round" opacity="0.3" /></svg>
    </div>
  );
}
