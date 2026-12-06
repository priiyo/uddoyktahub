"use client";
import { forwardRef } from "react";
import { motion, type HTMLMotionProps } from "motion/react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-brand-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(7,43,37,0.3)] hover:bg-brand-700",
  secondary: "bg-surface text-ink-900 border border-line shadow-xs hover:bg-ink-50 hover:border-line-strong",
  ghost: "text-ink-700 hover:bg-ink-100/70 hover:text-ink-900",
  subtle: "bg-brand-50 text-brand-700 hover:bg-brand-100",
  gold: "bg-gold-400 text-ink-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] hover:bg-gold-300",
  danger: "bg-danger-600 text-white hover:bg-[#9a1d14]",
  "danger-ghost": "text-danger-600 hover:bg-danger-50",
  dark: "bg-ink-900 text-white hover:bg-ink-800",
  lime: "bg-lime-300 text-night-900 shadow-[0_0_0_1px_rgba(200,241,105,0.4),0_8px_30px_-8px_rgba(200,241,105,0.55)] hover:bg-lime-200",
} as const;
const sizes = {
  xs: "h-7 px-2.5 text-xs gap-1 rounded-sm",
  sm: "h-8 px-3 text-[13px] gap-1.5 rounded-sm",
  md: "h-9.5 px-4 text-sm gap-2 rounded-md",
  lg: "h-11 px-5 text-[15px] gap-2 rounded-md",
  icon: "h-9 w-9 rounded-md justify-center",
  "icon-sm": "h-8 w-8 rounded-sm justify-center",
} as const;

export type ButtonProps = Omit<HTMLMotionProps<"button">, "children"> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  loading?: boolean;
  children?: React.ReactNode;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, className, children, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type={type}
      whileTap={disabled || loading ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 600, damping: 30 }}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "relative inline-flex shrink-0 select-none items-center font-medium whitespace-nowrap transition-[background-color,border-color,color,box-shadow] duration-150 disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </motion.button>
  );
});
