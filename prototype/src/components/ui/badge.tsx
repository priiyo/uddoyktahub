import { cn } from "@/lib/utils";

const tones = {
  neutral: "bg-ink-100 text-ink-700",
  brand: "bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100",
  gold: "bg-gold-50 text-gold-700 ring-1 ring-inset ring-gold-100",
  success: "bg-success-50 text-success-600 ring-1 ring-inset ring-[#cfe9da]",
  warning: "bg-warning-50 text-warning-600 ring-1 ring-inset ring-[#f3dfbd]",
  danger: "bg-danger-50 text-danger-600 ring-1 ring-inset ring-[#f6cfcb]",
  info: "bg-info-50 text-info-600 ring-1 ring-inset ring-[#d3e2f8]",
  dark: "bg-ink-900 text-white",
  outline: "text-ink-600 ring-1 ring-inset ring-line-strong",
} as const;
export type Tone = keyof typeof tones;

export function Badge({ tone = "neutral", dot, className, children }: { tone?: Tone; dot?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-5.5 items-center gap-1.5 rounded-full px-2 text-[11.5px] font-medium whitespace-nowrap", tones[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" aria-hidden />}
      {children}
    </span>
  );
}
