"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Logo } from "@/components/shared/logo";
import { LangToggle } from "./topbar";
import { useI18n } from "@/i18n";
import { WelcomeArt } from "@/components/auth/welcome-art";
import { AuthPanelCtx, IntentPreview, type Intent, type IntentDetails } from "@/components/auth/intent";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Right-panel preview that follows the sign-up intent form. */
function IntentStage({ intent, d, name }: { intent: Intent; d: IntentDetails; name: string }) {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const heads: Record<Intent, string> = {
    learn: tx("Your plan builds as you choose.", "আপনি বাছাই করলেই পরিকল্পনা তৈরি হয়।"),
    sell: tx("This is how buyers will see you.", "ক্রেতারা আপনাকে এভাবে দেখবেন।"),
    buy: tx("Your first request, ready to send.", "আপনার প্রথম অনুরোধ, পাঠাতে প্রস্তুত।"),
    institution: tx("Every cohort ends in a report.", "প্রতিটি ব্যাচ শেষ হয় একটি রিপোর্টে।"),
  };
  return (
    <div className="flex flex-1 flex-col">
      <div className="relative mx-auto my-auto flex min-h-[320px] w-full max-w-[380px] items-center justify-center">
        <div className="absolute inset-x-4 inset-y-2 rounded-[28px] border border-white/70 bg-white/30" aria-hidden />
        <AnimatePresence mode="wait">
          <motion.div key={intent} initial={reduce ? false : { opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.45, ease: EASE }} className="relative">
            <IntentPreview intent={intent} d={d} name={name} />
          </motion.div>
        </AnimatePresence>
      </div>
      <div>
        <AnimatePresence mode="wait">
          <motion.p key={intent} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.4, ease: EASE }} className="max-w-md text-[30px] leading-[1.1] font-semibold tracking-[-0.03em] text-night-900">{heads[intent]}</motion.p>
        </AnimatePresence>
        <p className="mt-5 text-right text-[11px] text-ink-400">{tx("Sample preview", "নমুনা প্রিভিউ")}</p>
      </div>
    </div>
  );
}

const TABS = [
  { href: "/login", en: "Sign in", bn: "সাইন ইন" },
  { href: "/register", en: "Sign up", bn: "সাইন আপ" },
  { href: "/reset-password", en: "Password", bn: "পাসওয়ার্ড" },
];

function AuthTabs() {
  const { tx } = useI18n();
  const path = usePathname() || "";
  return (
    <nav aria-label={tx("Account", "অ্যাকাউন্ট")} className="-mx-5 -mt-5 mb-6 grid grid-cols-3 border-b border-white/70 sm:-mx-8 sm:-mt-7">
      {TABS.map((t) => {
        const on = path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={`relative px-2 py-3.5 text-center text-[13.5px] font-medium transition-colors first:rounded-tl-[26px] last:rounded-tr-[26px] ${on ? "bg-white/70 text-brand-700" : "text-ink-500 hover:bg-white/40 hover:text-ink-800"}`}>
            {tx(t.en, t.bn)}
            {on && <span className="absolute inset-x-6 bottom-0 h-[2.5px] rounded-full bg-brand-500" aria-hidden />}
          </Link>
        );
      })}
    </nav>
  );
}

export function AuthShell({ children }: { children: React.ReactNode }) {
  const { tx } = useI18n();
  const [panel, setPanel] = useState<{ intent: Intent; d: IntentDetails; name: string } | null>(null);
  return (
    <AuthPanelCtx.Provider value={{ panel, setPanel }}>
    <div className="auth-bg relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <span className="auth-orb absolute -top-32 -left-24 h-[420px] w-[420px] bg-[#9fe3c7]" />
        <span className="auth-orb absolute top-1/3 -right-32 h-[520px] w-[520px] bg-[#a9dfe0]" />
        <span className="auth-orb absolute -bottom-40 left-1/3 h-[380px] w-[380px] bg-[#dcf79c] opacity-60" />
      </div>
      <div className="relative mx-auto flex min-h-dvh max-w-[1240px] flex-col px-3 sm:px-6 lg:px-10">
        <header className="flex h-16 items-center justify-between px-1">
          <Link href="/" aria-label="UddoyktaHub home"><Logo sub={tx("Bangladesh", "বাংলাদেশ")} /></Link>
          <LangToggle />
        </header>
        <div className="grid grid-cols-1 flex-1 items-start gap-8 pt-2 pb-8 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)] lg:gap-12 lg:pt-6">
          <div className="px-1 lg:hidden">
            <p className="text-[22px] leading-tight font-semibold tracking-[-0.02em] text-night-900">{tx("Welcome to UddoyktaHub", "উদ্যোক্তাহাবে স্বাগতম")}</p>
            <p className="mt-1 text-[13.5px] text-brand-700">{tx("Learn → Earn → Grow", "শিখুন → আয় করুন → এগিয়ে যান")}</p>
          </div>
          <section className="auth-glass min-w-0 rounded-[26px] p-5 sm:p-8 sm:pt-7">
            <AuthTabs />
            <main id="main">{children}</main>
          </section>
          <aside className="hidden flex-col items-center text-center lg:sticky lg:top-8 lg:flex">
            {panel ? (
              <div className="w-full max-w-[460px] text-left text-night-900"><IntentStage {...panel} /></div>
            ) : (
              <>
                <p className="mt-4 text-[13px] font-semibold tracking-[0.14em] text-brand-600 uppercase">{tx("Learn → Earn → Grow", "শিখুন → আয় করুন → এগিয়ে যান")}</p>
                <h2 className="mt-3 max-w-[520px] text-[38px] leading-[1.08] font-semibold tracking-[-0.03em] text-night-900 xl:text-[44px]">{tx("Welcome to UddoyktaHub", "উদ্যোক্তাহাবে স্বাগতম")}</h2>
                <p className="mt-3 max-w-[440px] text-[15px] text-ink-600">{tx("Learn a skill in Bangla, sell what you make, and get paid by bKash, Nagad or card, all in one place.", "বাংলায় দক্ষতা শিখুন, নিজের তৈরি জিনিস বিক্রি করুন, আর বিকাশ, নগদ বা কার্ডে টাকা পান, সব এক জায়গায়।")}</p>
                <WelcomeArt className="mt-2 w-full max-w-[560px]" />
              </>
            )}
          </aside>
        </div>
        <p className="px-5 pb-5 text-center text-[11.5px] text-ink-500">{tx("Prototype · all data is sample data", "প্রোটোটাইপ · সব ডেটা নমুনা")}</p>
      </div>
    </div>
    </AuthPanelCtx.Provider>
  );
}
