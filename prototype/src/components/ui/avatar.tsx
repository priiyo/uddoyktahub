import { cn, initials } from "@/lib/utils";
export function Avatar({ name, hue = 160, size = 32, className, ring }: { name: string; hue?: number; size?: number; className?: string; ring?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none", ring && "ring-2 ring-surface", className)}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, size * 0.38),
        background: `linear-gradient(140deg, hsl(${hue} 45% 92%), hsl(${hue} 40% 84%))`,
        color: `hsl(${hue} 45% 26%)`,
      }}
    >
      {initials(name)}
    </span>
  );
}
