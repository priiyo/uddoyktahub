"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { Logo } from "@/components/shared/logo";
import { LangToggle } from "./topbar";
import { useI18n } from "@/i18n";
import { Cover } from "@/components/shared/cards";
import { PHOTOS } from "@/data/photos";

export function AuthShell({ children }: { children: React.ReactNode }) {
  const { tx } = useI18n();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden overflow-hidden bg-brand-800 text-white lg:flex lg:flex-col">
        <Cover hue={150} photo={PHOTOS.onlineSeller} width={1000} priority className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/85 via-ink-900/30 to-ink-900/40" aria-hidden />
        <div className="relative flex flex-1 flex-col p-10">
          <Link href="/" aria-label="UddoyktaHub home">
            <Logo light sub={tx("Bangladesh", "বাংলাদেশ")} />
          </Link>
          <div className="mt-auto max-w-md">
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-[34px] leading-[1.1] font-semibold tracking-[-0.03em]">
              {tx("Learn it, make it, sell it. In one place, in Bangla.", "শিখুন, বানান, বিক্রি করুন। এক জায়গায়, বাংলায়।")}
            </motion.p>
            <p className="mt-4 text-[12px] text-white/60">{tx("Photo: Rifki Kurniawan on Unsplash (free licence)", "ছবি: রিফকি কুরনিয়াওয়ান, আনস্প্ল্যাশ (ফ্রি লাইসেন্স)")}</p>
          </div>
        </div>
      </aside>
      <div className="paper-grain flex flex-col">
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
