"use client";
import * as M from "@radix-ui/react-dropdown-menu";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export const Menu = M.Root;
export const MenuTrigger = M.Trigger;
export function MenuContent({ children, align = "end", className, sideOffset = 6 }: { children: React.ReactNode; align?: "start" | "end" | "center"; className?: string; sideOffset?: number }) {
  return (
    <M.Portal>
      <M.Content align={align} sideOffset={sideOffset} asChild collisionPadding={8}>
        <motion.div
          initial={{ opacity: 0, y: -4, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className={cn("z-50 min-w-[200px] overflow-hidden rounded-lg border border-line bg-surface p-1 shadow-overlay", className)}
        >
          {children}
        </motion.div>
      </M.Content>
    </M.Portal>
  );
}
export function MenuItem({ children, onSelect, icon, danger, disabled, className }: { children: React.ReactNode; onSelect?: () => void; icon?: React.ReactNode; danger?: boolean; disabled?: boolean; className?: string }) {
  return (
    <M.Item
      disabled={disabled}
      onSelect={onSelect}
      className={cn(
        "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-[13.5px] outline-none select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[highlighted]:bg-ink-100/70",
        danger ? "text-danger-600" : "text-ink-800",
        className,
      )}
    >
      {icon && <span className="text-ink-400 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
      {children}
    </M.Item>
  );
}
export function MenuLabel({ children }: { children: React.ReactNode }) {
  return <M.Label className="px-2.5 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-ink-400 uppercase">{children}</M.Label>;
}
export function MenuSeparator() {
  return <M.Separator className="my-1 h-px bg-line" />;
}
