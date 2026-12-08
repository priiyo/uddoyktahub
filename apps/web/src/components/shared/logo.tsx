import { cn } from "@/lib/utils";

/**
 * UddoyktaHub logo "F1" (Boss-approved 08 Dec 2026): a sprout in a rounded square.
 * Ivory stem, gold leaf (top right), lime leaf (left) on deep green with a fine gold rim.
 * The icon is the same on dark and light backgrounds; only the wordmark colours change.
 */
export const LOGO = {
  green: "#123F35",
  gold: "#E8A33D",
  goldOnLight: "#B36B00",
  ivory: "#F5EFE3",
  lime: "#C6F04D",
} as const;

export function LogoMark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={cn("shrink-0", className)} aria-hidden>
      <rect x="4.6" y="4.6" width="54.8" height="54.8" rx="17" fill={LOGO.green} stroke={LOGO.gold} strokeWidth="1.2" />
      <path d="M32 56V35" stroke={LOGO.ivory} strokeWidth="3" strokeLinecap="round" />
      <path d="M32 37C32 25 41 20 50 20C50 32 43 37 32 37Z" fill={LOGO.gold} />
      <path d="M32 44C32 35 23 30 15 30C15 40 22 44 32 44Z" fill={LOGO.lime} />
    </svg>
  );
}

/**
 * Full lockup. `light` = the logo sits on a DARK surface (ivory wordmark, bright gold "Hub");
 * default = on a light surface (dark green wordmark, deeper gold "Hub" for contrast).
 */
export function Logo({ className, sub, light, tagline }: { className?: string; sub?: string; light?: boolean; tagline?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="leading-none">
        <span
          className="font-logo block text-[18px] font-bold tracking-[-0.3px]"
          style={{ color: light ? LOGO.ivory : LOGO.green }}
        >
          Uddoykta<span style={{ color: light ? LOGO.gold : LOGO.goldOnLight }}>Hub</span>
        </span>
        {tagline && (
          <span className="font-logo mt-1 block text-[9px] font-bold uppercase tracking-[4px]" style={{ color: light ? "rgba(245,239,227,.6)" : "rgba(18,63,53,.6)" }}>
            Grow your own
          </span>
        )}
        {sub && <span className={cn("mt-1 block text-[10.5px] font-medium", light ? "text-white/60" : "text-ink-400")}>{sub}</span>}
      </span>
    </span>
  );
}
