"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { Logo } from "@/components/shared/logo";
import { LangToggle } from "./topbar";
import { useI18n } from "@/i18n";

export function AuthShell({ children }: { children: React.ReactNode }) {
  const { tx } = useI18n();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden overflow-hidden bg-brand-700 p-10 text-white lg:flex lg:flex-col">
        <Link href="/" aria-label="UddoyktaHub home">
          <Logo light sub={tx("Bangladesh", "বাংলাদেশ")} />
        </Link>
        <div className="mt-auto max-w-md">
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-[30px] leading-tight font-semibold tracking-[-0.02em]">
            {tx("“The course taught me to price my kantha. The marketplace brought my first corporate order.”", "“কোর্সটি আমাকে নকশিকাঁথার দাম ঠিক করতে শিখিয়েছে। মার্কেটপ্লেস এনে দিয়েছে প্রথম কর্পোরেট অর্ডার।”")}
          </motion.p>
          <p className="mt-4 text-[14px] text-white/70">{tx("Rahima Akter · Rajshahi · sample persona", "রহিমা আক্তার · রাজশাহী · নমুনা পারসোনা")}</p>
        </div>
        <div className="mt-10 grid grid-cols-5 gap-2 text-[11px] text-white/60">
          {[tx("Learn", "শিখুন"), tx("Build", "গড়ুন"), tx("Launch", "চালু"), tx("Earn", "আয়"), tx("Scale", "বড় হোন")].map((s, i) => (
            <div key={s}>
              <motion.div className="h-1 rounded-full bg-gold-300" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} style={{ originX: 0 }} transition={{ delay: 0.3 + i * 0.15, duration: 0.5 }} />
              <p className="mt-2">{s}</p>
            </div>
          ))}
        </div>
        <svg className="pointer-events-none absolute -top-20 -right-24 h-[420px] w-[420px] opacity-[0.12]" viewBox="0 0 100 100" aria-hidden>
          {[46, 38, 30, 22].map((r, i) => (
            <circle key={r} cx="50" cy="50" r={r} fill="none" stroke={i % 2 ? "#e8a33d" : "#fff"} strokeDasharray="2 4" />
          ))}
        </svg>
      </aside>
      <div className="flex flex-col">
        <div className="flex h-16 items-center justify-between px-5 sm:px-8">
          <Link href="/" className="lg:invisible" aria-label="UddoyktaHub home">
            <Logo />
          </Link>
          <LangToggle />
        </div>
        <main id="main" className="flex flex-1 items-start justify-center px-5 pt-4 pb-16 sm:px-8 lg:items-center">
          <div className="w-full max-w-[460px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
