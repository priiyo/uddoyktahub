import { cn } from "@/lib/utils";

/** Original UddoyktaHub mark: a rising path (Learn → Scale) ending in a sprouting leaf. */
export function LogoMark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#0f5c4d" />
      <path d="M7 22.5l5.5-5 4 3.2L24 12" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24.6 6.8c-3.3.3-5.4 2.7-5 5.8 3.2-.2 5.4-2.6 5-5.8z" fill="#e8a33d" />
    </svg>
  );
}

export function Logo({ className, sub, light }: { className?: string; sub?: string; light?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="leading-none">
        <span className={cn("block text-[16px] font-semibold tracking-[-0.02em]", light ? "text-white" : "text-ink-900")}>
          Uddoykta<span className={light ? "text-gold-300" : "text-brand-600"}>Hub</span>
        </span>
        {sub && <span className={cn("mt-1 block text-[10.5px] font-medium", light ? "text-white/60" : "text-ink-400")}>{sub}</span>}
      </span>
    </span>
  );
}
