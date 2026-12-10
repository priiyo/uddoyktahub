"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Big CTA banner in the lime accent, with drifting rings and a shine sweep. */
export function LandingCtaBanner() {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  return (
    <section>
      <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 30, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, ease: EASE }}
          className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-lime-300 via-[#b8ec7a] to-mint-400 px-6 py-12 text-night-900 sm:px-12 sm:py-16"
        >
          <span className="cta-ring pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full border-[28px] border-white/25" aria-hidden />
          <span className="cta-ring-slow pointer-events-none absolute -bottom-28 left-[30%] h-64 w-64 rounded-full border-[20px] border-night-900/[0.06]" aria-hidden />
          <span className="cta-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent" aria-hidden />
          <div className="relative grid grid-cols-1 gap-8 md:grid-cols-[1.4fr_1fr] md:items-center">
            <div>
              <h2 className="text-[32px] leading-[1.05] font-semibold tracking-[-0.03em] sm:text-[48px]">
                {tx("Your business", "আপনার ব্যবসা")} <span className="font-display font-normal italic">{tx("begins with a single skill.", "শুরু হোক একটি দক্ষতা দিয়ে।")}</span>
              </h2>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row md:flex-col md:items-end">
              <Link href="/programmes" className="group inline-flex items-center justify-center gap-2 rounded-full bg-night-900 px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_30px_-12px_rgba(16,48,42,0.7)] transition hover:bg-night-800">
                {tx("Start for free", "ফ্রিতে শুরু করুন")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link href="/institutions" className="group inline-flex items-center justify-center gap-2 rounded-full border border-night-900/20 bg-white/50 px-6 py-3.5 text-[15px] font-semibold text-night-900 backdrop-blur transition hover:bg-white/80">
                {tx("Become a sponsor", "স্পনসর হোন")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
