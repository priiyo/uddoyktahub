"use client";
import { Children, cloneElement, forwardRef, isValidElement, useId } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const base =
  "w-full rounded-md border border-line bg-surface px-3 text-sm text-ink-900 shadow-xs placeholder:text-ink-400 transition-[border-color,box-shadow] duration-150 hover:border-line-strong focus:border-brand-500 focus:outline-none focus:ring-3 focus:ring-brand-500/15 disabled:bg-ink-50 disabled:text-ink-400 aria-[invalid=true]:border-danger-600 aria-[invalid=true]:focus:ring-danger-600/15";

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { leading?: React.ReactNode; trailing?: React.ReactNode }>(
  function Input({ className, leading, trailing, ...p }, ref) {
    if (!leading && !trailing) return <input ref={ref} className={cn(base, "h-9.5", className)} {...p} />;
    return (
      <div className="relative">
        {leading && <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-400">{leading}</span>}
        <input ref={ref} className={cn(base, "h-9.5", leading && "pl-9", trailing && "pr-10", className)} {...p} />
        {trailing && <span className="absolute top-1/2 right-2 -translate-y-1/2">{trailing}</span>}
      </div>
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn(base, "min-h-24 py-2.5 leading-relaxed", className)} {...p} />;
});

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...p }, ref) {
  return (
    <div className="relative">
      <select ref={ref} className={cn(base, "h-9.5 appearance-none pr-9", className)} {...p}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden />
    </div>
  );
});

export function Field({
  label, hint, error, children, required, className, htmlFor, optional,
}: { label?: React.ReactNode; hint?: React.ReactNode; error?: string | false; children: React.ReactNode; required?: boolean; className?: string; htmlFor?: string; optional?: string }) {
  // Link the label to a single form control automatically so screen readers (and tests) find it by its label.
  const auto = useId();
  const only = Children.count(children) === 1 && isValidElement(children) && children.type !== "div" ? (children as React.ReactElement<{ id?: string }>) : null;
  const ctrlId = htmlFor ?? only?.props.id ?? (only ? auto : undefined);
  if (only && !only.props.id && !htmlFor) children = cloneElement(only, { id: ctrlId });
  htmlFor = ctrlId;
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor} className="flex items-center gap-1 text-[13px] font-medium text-ink-800">
          {label}
          {required && <span className="text-danger-600" aria-hidden>*</span>}
          {optional && <span className="font-normal text-ink-400">· {optional}</span>}
        </label>
      )}
      {children}
      <AnimatePresence initial={false} mode="wait">
        {error ? (
          <motion.p
            key="e"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="flex items-center gap-1.5 text-[12.5px] text-danger-600"
            role="alert"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {error}
          </motion.p>
        ) : hint ? (
          <motion.p key="h" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[12.5px] text-ink-500">
            {hint}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function Checkbox({ checked, onChange, label, description, disabled, id }: { checked: boolean; onChange: (v: boolean) => void; label?: React.ReactNode; description?: React.ReactNode; disabled?: boolean; id?: string }) {
  const auto = useId();
  const cid = id ?? auto;
  return (
    <label htmlFor={cid} className={cn("flex items-start gap-2.5", disabled ? "opacity-50" : "cursor-pointer")}>
      <span className="relative mt-0.5 inline-flex">
        <input id={cid} type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span className={cn("flex h-4.5 w-4.5 items-center justify-center rounded-[5px] border transition-colors duration-150 peer-focus-visible:ring-3 peer-focus-visible:ring-brand-500/25", checked ? "border-brand-600 bg-brand-600" : "border-line-strong bg-surface")}>
          <AnimatePresence>
            {checked && (
              <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ type: "spring", stiffness: 700, damping: 30 }}>
                <Check className="h-3 w-3 text-white" strokeWidth={3} />
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </span>
      {(label || description) && (
        <span className="min-w-0">
          {label && <span className="block text-sm text-ink-800">{label}</span>}
          {description && <span className="block text-[12.5px] text-ink-500">{description}</span>}
        </span>
      )}
    </label>
  );
}

export function Switch({ checked, onChange, label, disabled, size = "md" }: { checked: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean; size?: "sm" | "md" }) {
  const w = size === "sm" ? 28 : 36;
  const h = size === "sm" ? 16 : 20;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 disabled:opacity-40", checked ? "bg-brand-600" : "bg-ink-200")}
      style={{ width: w, height: h }}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 700, damping: 35 }}
        className="block rounded-full bg-white shadow-sm"
        style={{ width: h - 4, height: h - 4, marginLeft: checked ? w - h + 2 : 2 }}
      />
    </button>
  );
}

export function RadioCards<T extends string>({ value, onChange, options, columns = 2, name }: { value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode; description?: React.ReactNode; icon?: React.ReactNode; disabled?: boolean }[]; columns?: number; name: string }) {
  return (
    <div role="radiogroup" className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${columns >= 3 ? 150 : 200}px, 1fr))` }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <label
            key={o.value}
            className={cn(
              "relative flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-[border-color,background-color,box-shadow] duration-150",
              on ? "border-brand-500 bg-brand-50/60 shadow-[0_0_0_3px_rgba(29,122,101,0.12)]" : "border-line bg-surface hover:border-line-strong",
              o.disabled && "cursor-not-allowed opacity-50",
            )}
          >
            <input type="radio" name={name} className="sr-only" checked={on} disabled={o.disabled} onChange={() => onChange(o.value)} />
            {o.icon && <span className={cn("mt-0.5", on ? "text-brand-600" : "text-ink-400")}>{o.icon}</span>}
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-ink-900">{o.label}</span>
              {o.description && <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-500">{o.description}</span>}
            </span>
            <span className={cn("mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border", on ? "border-brand-600" : "border-line-strong")}>
              {on && <motion.span layoutId={`rc-${name}`} className="h-2 w-2 rounded-full bg-brand-600" />}
            </span>
          </label>
        );
      })}
    </div>
  );
}

/** Segmented control with sliding indicator. */
export function Segmented<T extends string>({ value, onChange, options, size = "md", id }: { value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode }[]; size?: "sm" | "md"; id: string }) {
  return (
    <div role="tablist" className={cn("inline-flex rounded-md bg-ink-100/80 p-0.5", size === "sm" ? "text-xs" : "text-[13px]")}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn("relative rounded-[7px] font-medium transition-colors", size === "sm" ? "h-6.5 px-2.5" : "h-7.5 px-3", o.value === value ? "text-ink-900" : "text-ink-500 hover:text-ink-800")}
        >
          {o.value === value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-[7px] bg-surface shadow-xs" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
