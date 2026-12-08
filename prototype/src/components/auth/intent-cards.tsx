"use client";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { IntentArt } from "./intent-art";
import type { Intent } from "./intent";

/** Sign-up role picker: a premium card with its own illustration per choice (radio group). */
export function IntentCards({ value, onChange, options }: { value: Intent; onChange: (v: Intent) => void; options: { value: Intent; label: string; description: string }[] }) {
  return (
    <div role="radiogroup" className="grid grid-cols-2 gap-2.5 sm:gap-3">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <label
            key={o.value}
            className={cn(
              "group relative flex cursor-pointer flex-col overflow-hidden rounded-[18px] border bg-white/80 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5",
              on ? "border-brand-500 shadow-[0_0_0_3px_rgba(29,122,101,0.14),0_18px_36px_-22px_rgba(15,92,77,0.55)]" : "border-white shadow-[0_10px_28px_-22px_rgba(16,48,42,0.5)] hover:border-brand-200",
            )}
          >
            <input type="radio" name="intent" className="sr-only" checked={on} onChange={() => onChange(o.value)} />
            <span className={cn("relative block bg-gradient-to-br transition-colors duration-200", on ? "from-[#d6f3e6] via-[#e8f8f0] to-[#effbd9]" : "from-[#eaf6f0] via-[#f3faf6] to-[#f4f9ec]")}>
              <IntentArt intent={o.value} className="mx-auto block h-[96px] w-full py-1 sm:h-[112px]" />
              <span className={cn("absolute top-2 left-2 flex h-5 w-5 items-center justify-center rounded-full border transition-colors", on ? "border-brand-600 bg-brand-600 text-white" : "border-ink-200 bg-white/90")}>
                {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}><Check className="h-3 w-3" strokeWidth={3} /></motion.span>}
              </span>
            </span>
            <span className="block px-3 pt-2.5 pb-3">
              <span className={cn("block text-[13.5px] leading-snug font-semibold", on ? "text-brand-700" : "text-ink-900")}>{o.label}</span>
              <span className="mt-0.5 block text-[12px] leading-snug text-ink-500">{o.description}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}
