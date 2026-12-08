"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { Menu as MenuIcon } from "lucide-react";
import { useScrolled } from "@/hooks/use-scrolled";
import { cn } from "@/lib/utils";

export type DockItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; on?: boolean; badge?: number; ai?: boolean };

/** Shared bottom dock (public site and workspace). Dark glass, large tap targets, labels always visible. */
export function Dock({ items, onMenu, menuLabel, menuAria, ariaLabel = "Quick navigation" }: { items: DockItem[]; onMenu: () => void; menuLabel: string; menuAria?: string; ariaLabel?: string }) {
  const scrolled = useScrolled();
  return (
    <nav aria-label={ariaLabel} className="dock-nav pointer-events-none fixed inset-x-0 z-40 px-3 lg:hidden">
      <div data-scrolled={scrolled} className="glass-dark pointer-events-auto mx-auto grid h-[64px] max-w-[460px] grid-cols-5 items-stretch rounded-[22px] p-1.5 text-white">
        {items.map((it) => {
          const I = it.icon;
          return (
            <Link key={it.href + it.label} href={it.href} aria-current={it.on ? "page" : undefined} className="group relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl focus-visible:outline-lime-300">
              {it.on && <motion.span layoutId="dock-on" className="absolute inset-0 rounded-2xl bg-white/[0.14] ring-1 ring-white/15 ring-inset" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
              <span className={cn("relative flex h-7 w-11 items-center justify-center rounded-full transition-colors", it.on ? "bg-lime-300 text-night-900" : it.ai ? "bg-lime-300/15 ring-1 ring-lime-300/60" : "text-white/90 group-hover:text-white")}>
                <I className="h-[18px] w-[18px]" />
                {!!it.badge && <span className="absolute -top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-bold text-white ring-2 ring-night-900">{it.badge}</span>}
              </span>
              <span className={cn("relative max-w-full truncate px-0.5 text-[11px] leading-tight font-medium", it.on ? "text-white" : "text-white/85")}>{it.label}</span>
            </Link>
          );
        })}
        <button type="button" onClick={onMenu} aria-label={menuAria ?? menuLabel} aria-haspopup="dialog" className="group relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl focus-visible:outline-lime-300">
          <span className="flex h-7 w-11 items-center justify-center rounded-full text-white/90 group-hover:text-white">
            <MenuIcon className="h-[18px] w-[18px]" />
          </span>
          <span className="max-w-full truncate px-0.5 text-[11px] leading-tight font-medium text-white/85">{menuLabel}</span>
        </button>
      </div>
    </nav>
  );
}

