"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { FunctionPanel } from "@/components/shared/dashboard";
import { cn } from "@/lib/utils";
import { AlertTriangle, BookOpen, Box, Calendar, ChartColumn, CheckCheck, Clock, CreditCard, Eye, FileText, Flag, Gauge, HeartPulse, Image, Layers, LifeBuoy, Lightbulb, ListTodo, Map, PieChart, Play, Scale, Settings2, ShieldCheck, Store, Tag, Truck, Users } from "lucide-react";

const PANEL_ICONS = { alert: AlertTriangle, book: BookOpen, box: Box, cal: Calendar, chart: ChartColumn, check: CheckCheck, clock: Clock, card: CreditCard, eye: Eye, file: FileText, flag: Flag, gauge: Gauge, heart: HeartPulse, image: Image, layers: Layers, life: LifeBuoy, list: ListTodo, map: Map, pie: PieChart, play: Play, scale: Scale, gear: Settings2, shield: ShieldCheck, spark: Lightbulb, store: Store, tag: Tag, truck: Truck, users: Users } as const;
export type PanelIcon = keyof typeof PANEL_ICONS;

export const EASE = [0.22, 1, 0.36, 1] as const;

/** Dark band that opens each entrepreneur page, in the landing page's colours. Art sits on the right on wide screens. */
export function EntHero({ eyebrow, title, sub, actions, art, className }: { eyebrow?: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode; art?: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <section className={cn("relative mb-6 overflow-hidden rounded-[24px] bg-night-900 text-white", className)}>
      <div className="spot-dots pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <div className={cn("relative grid gap-6 p-5 sm:p-7", art && "lg:grid-cols-[1.1fr_1fr] lg:items-center")}>
        <div className="min-w-0">
          {eyebrow && <p className="text-[12.5px] font-medium text-white/55">{eyebrow}</p>}
          <motion.h1 initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }} className="mt-1.5 text-[26px] leading-[1.1] font-semibold tracking-[-0.03em] sm:text-[32px]">{title}</motion.h1>
          {sub && <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15, duration: 0.6 }} className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-white/70">{sub}</motion.div>}
          {actions && <motion.div initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.6, ease: EASE }} className="mt-5 flex flex-wrap gap-2.5">{actions}</motion.div>}
        </div>
        {art && <div className="min-w-0">{art}</div>}
      </div>
    </section>
  );
}

/** Light ghost button for dark bands. */
export const ghostOnDark = "border border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white";

/** White rounded panel used across the entrepreneur workspace. */
export function Panel({ children, className, title, action, sub, delay = 0, icon, tone = "#0f5c4d" }: { children: React.ReactNode; className?: string; title?: React.ReactNode; action?: React.ReactNode; sub?: React.ReactNode; delay?: number; icon?: PanelIcon; tone?: string }) {
  const reduce = useReducedMotion();
  const Icon = icon ? PANEL_ICONS[icon] : null;
  return (
    <motion.section initial={reduce ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ delay, duration: 0.55, ease: EASE }} className={cn("min-w-0 rounded-[20px] border border-black/[0.05] bg-surface p-5 shadow-[0_1px_2px_rgba(16,48,42,0.04),0_12px_28px_-16px_rgba(16,48,42,0.14)]", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            {Icon && <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `${tone}14`, color: tone, boxShadow: `inset 0 0 0 1px ${tone}1f` }}><Icon className="h-[17px] w-[17px]" strokeWidth={2} /></span>}
            <div className="min-w-0">
              {title && <h2 className={cn("text-[15.5px] font-semibold text-ink-900", Icon && !sub && "leading-9")}>{title}</h2>}
              {sub && <p className="mt-0.5 text-[12.5px] text-ink-500">{sub}</p>}
            </div>
          </div>
          {action && <div className={cn("shrink-0", Icon && "pt-2")}>{action}</div>}
        </div>
      )}
      {children}
    </motion.section>
  );
}

/** Animated ring with a number in the middle. */
export function Ring({ value, size = 96, stroke = 9, color = "#1d7a65", track = "#e8eeeb", children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: React.ReactNode }) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: reduce ? c * (1 - value / 100) : c }} whileInView={{ strokeDashoffset: c * (1 - Math.min(100, value) / 100) }} viewport={{ once: true }} transition={{ duration: 1.2, ease: EASE }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

/** Counts up from 0 once on mount. */
export function useCount(to: number, ms = 1000) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) { setV(to); return; }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / ms); setV(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, reduce]);
  return v;
}

/** Traceability panel moved to the foot of the page so it doesn't crowd the content. */
export function FnFooter({ id }: { id: string }) {
  return <div className="mt-8 opacity-90">{/* SRS Appendix F mapping for reviewers */}<FunctionPanel id={id} /></div>;
}

/** Small figure tiles for the right side of a dark hero. Values animate in one after another. */
export function HeroStats({ items }: { items: { l: React.ReactNode; v: React.ReactNode; accent?: boolean }[] }) {
  const reduce = useReducedMotion();
  return (
    <div className={cn("grid gap-2.5", items.length >= 3 ? "grid-cols-3" : "grid-cols-2")}>
      {items.map((it, i) => (
        <motion.div key={i} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.08, duration: 0.5, ease: EASE }} className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.05] p-3.5">
          <p className={cn("truncate text-[20px] leading-none font-semibold tabular sm:text-[22px]", it.accent ? "text-lime-300" : "text-white")}>{it.v}</p>
          <p className="mt-1.5 text-[11.5px] leading-tight text-white/55">{it.l}</p>
        </motion.div>
      ))}
    </div>
  );
}
