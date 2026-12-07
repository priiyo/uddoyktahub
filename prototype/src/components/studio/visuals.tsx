"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Building2, Calculator, Check, FileCheck2, FileText, LayoutGrid, Store, UserRound } from "lucide-react";
import { useI18n } from "@/i18n";
import { EASE } from "@/components/ent/kit";
import { cn } from "@/lib/utils";

export const STEP_ICON: Record<string, typeof Check> = { profile: Building2, canvas: LayoutGrid, persona: UserRound, pricing: Calculator, plan: FileText, documents: FileCheck2, offer: Store };
export const STEP_SHORT: Record<string, [string, string]> = { profile: ["Profile", "প্রোফাইল"], canvas: ["Canvas", "ক্যানভাস"], persona: ["Persona", "পারসোনা"], pricing: ["Pricing", "দাম"], plan: ["Plan", "পরিকল্পনা"], documents: ["Documents", "ডকুমেন্ট"], offer: ["Offer", "অফার"] };

type Step = { k: string; done: boolean; href: string };

/** The launch path: one node per launch step, a filled track, and the next step marked. */
export function LaunchPath({ steps, dark }: { steps: Step[]; dark?: boolean }) {
  const { lang } = useI18n();
  const reduce = useReducedMotion();
  const next = steps.findIndex((s) => !s.done);
  const lastDone = steps.reduce((m, s, i) => (s.done ? i : m), -1);
  const frac = Math.max(0, (next === -1 ? steps.length - 1 : Math.max(lastDone, next - 1)) / (steps.length - 1));
  return (
    <div className="relative">
      <div className={cn("absolute top-[21px] right-[7%] left-[7%] h-1 rounded-full", dark ? "bg-white/10" : "bg-ink-100")} />
      <motion.div className={cn("absolute top-[21px] left-[7%] h-1 w-[86%] origin-left rounded-full", dark ? "bg-lime-300" : "bg-studio-600")} initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: frac }} transition={{ duration: 1.2, ease: EASE }} />
      <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((s, i) => {
          const I = STEP_ICON[s.k] ?? Check;
          const isNext = i === next;
          return (
            <li key={s.k} className="flex flex-col items-center">
              <Link href={s.href} className="flex flex-col items-center text-center" aria-label={STEP_SHORT[s.k]?.[lang === "bn" ? 1 : 0]}>
                <motion.span initial={reduce ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.1 + i * 0.07, ease: EASE }}
                  className={cn("relative flex h-[46px] w-[46px] items-center justify-center rounded-2xl transition-transform hover:-translate-y-0.5",
                    s.done ? (dark ? "bg-lime-300 text-night-900" : "bg-studio-600 text-white") : isNext ? (dark ? "bg-night-950 text-lime-300 ring-2 ring-lime-300" : "bg-white text-studio-600 ring-2 ring-studio-600") : dark ? "bg-night-800 text-white/40 ring-1 ring-white/10" : "bg-white text-ink-300 ring-1 ring-ink-200")}>
                  <I className="h-5 w-5" />
                  {s.done && <span className={cn("absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full ring-2", dark ? "bg-night-900 text-lime-300 ring-night-900" : "bg-success-600 text-white ring-white")}><Check className="h-2.5 w-2.5" /></span>}
                  {isNext && !reduce && <span className={cn("absolute inset-0 animate-ping rounded-2xl opacity-30", dark ? "bg-lime-300" : "bg-studio-600")} />}
                </motion.span>
                <span className={cn("mt-2 hidden text-[11.5px] leading-tight font-medium sm:block", dark ? (s.done || isNext ? "text-white" : "text-white/45") : s.done || isNext ? "text-ink-900" : "text-ink-400")}>{STEP_SHORT[s.k]?.[lang === "bn" ? 1 : 0]}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Small round meter used on studio tiles. */
export function MiniRing({ value, color = "#b04a1e", size = 44, children }: { value: number; color?: string; size?: number; children?: React.ReactNode }) {
  const reduce = useReducedMotion();
  const r = size / 2 - 4, c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`${color}22`} strokeWidth={4} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeDasharray={c} initial={reduce ? false : { strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(1, Math.max(0, value))) }} transition={{ duration: 1, ease: EASE }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </span>
  );
}

/** Split free text into short chips (comma / new line / semicolon). */
export const toChips = (s: string) => s.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
