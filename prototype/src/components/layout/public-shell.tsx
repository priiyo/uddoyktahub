"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight, Menu as MenuIcon } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/dialog";
import { LangToggle } from "./topbar";
import { useI18n } from "@/i18n";
import { useHydrated, useSession } from "@/hooks/use-session";
import { ROLES } from "@/lib/rbac";
import { cn } from "@/lib/utils";

export function PublicShell({ children }: { children: React.ReactNode }) {
  const { tx } = useI18n();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const { user, role } = useSession();
  const [open, setOpen] = useState(false);
  const links = [
    { href: "/programmes", label: tx("Academy", "একাডেমি") },
    { href: "/marketplace", label: tx("Marketplace", "মার্কেটপ্লেস") },
    { href: "/institutions", label: tx("For institutions", "প্রতিষ্ঠানের জন্য") },
    { href: "/plans", label: tx("Pricing", "মূল্য") },
    { href: "/help", label: tx("Help", "সহায়তা") },
  ];
  const signedIn = hydrated && user;
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="demo-stripes border-b border-gold-200 bg-gold-50 px-4 py-1.5 text-center text-[12px] text-gold-700">
        <b className="tracking-wide">DEMO</b> · {tx("Interactive prototype with sample data. No real payments, messages or personal data.", "নমুনা ডেটাসহ ইন্টারঅ্যাকটিভ প্রোটোটাইপ। কোনো আসল পেমেন্ট, বার্তা বা ব্যক্তিগত তথ্য নেই।")}
      </div>
      <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-6 px-4 sm:px-6">
          <Link href="/" aria-label="UddoyktaHub home">
            <Logo sub={tx("Bangladesh", "বাংলাদেশ")} />
          </Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {links.map((l) => {
              const on = pathname === l.href || pathname.startsWith(l.href + "/");
              return (
                <Link key={l.href} href={l.href} className={cn("relative rounded-md px-3 py-2 text-[14px] font-medium transition-colors", on ? "text-ink-900" : "text-ink-600 hover:text-ink-900")}>
                  {on && <motion.span layoutId="pub-nav" className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-brand-600" />}
                  {l.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <LangToggle />
            {signedIn ? (
              <Link href={role ? ROLES[role].home : "/app"}>
                <Button size="sm" aria-label={tx("Open workspace", "ওয়ার্কস্পেস খুলুন")}>
                  <span className="hidden min-[400px]:inline">{tx("Open workspace", "ওয়ার্কস্পেস খুলুন")}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login" className="hidden sm:block">
                  <Button variant="ghost" size="sm">
                    {tx("Sign in", "সাইন ইন")}
                  </Button>
                </Link>
                <Link href="/register" className="hidden sm:block">
                  <Button size="sm">{tx("Get started", "শুরু করুন")}</Button>
                </Link>
              </>
            )}
            <button onClick={() => setOpen(true)} className="flex h-9 w-9 items-center justify-center rounded-md text-ink-600 hover:bg-ink-100 lg:hidden" aria-label={tx("Open menu", "মেনু খুলুন")}>
              <MenuIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>
      <Sheet open={open} onOpenChange={setOpen} title="Menu" side="right">
        <div className="p-5">
          <Logo />
          <nav className="mt-6 flex flex-col gap-1">
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-md px-3 py-2.5 text-[15px] font-medium text-ink-800 hover:bg-ink-100">
                {l.label}
              </Link>
            ))}
          </nav>
          {!signedIn && (
            <div className="mt-6 grid gap-2">
              <Link href="/login" onClick={() => setOpen(false)}>
                <Button variant="secondary" className="w-full">
                  {tx("Sign in", "সাইন ইন")}
                </Button>
              </Link>
              <Link href="/register" onClick={() => setOpen(false)}>
                <Button className="w-full">{tx("Get started", "শুরু করুন")}</Button>
              </Link>
            </div>
          )}
        </div>
      </Sheet>
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}

function Footer() {
  const { tx } = useI18n();
  const cols = [
    { t: tx("Platform", "প্ল্যাটফর্ম"), l: [["/programmes", tx("Academy", "একাডেমি")], ["/marketplace", tx("Marketplace", "মার্কেটপ্লেস")], ["/plans", tx("Plans", "প্ল্যান")], ["/verify-certificate", tx("Verify a certificate", "সনদ যাচাই")]] },
    { t: tx("For partners", "অংশীদারদের জন্য"), l: [["/institutions", tx("Institutions & sponsors", "প্রতিষ্ঠান ও স্পনসর")], ["/register", tx("Become a seller", "বিক্রেতা হোন")], ["/contact", tx("Contact sales", "বিক্রয় বিভাগে যোগাযোগ")]] },
    { t: tx("Support", "সহায়তা"), l: [["/help", tx("Help centre", "সহায়তা কেন্দ্র")], ["/legal/terms", tx("Terms", "শর্তাবলি")], ["/legal/privacy", tx("Privacy", "গোপনীয়তা")], ["/legal/refunds", tx("Refund policy", "রিফান্ড নীতি")]] },
  ];
  return (
    <footer className="mt-20 border-t border-line bg-ink-900 text-white/70">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo light sub={tx("Bangladesh · DEMO", "বাংলাদেশ · ডেমো")} />
          <p className="mt-4 max-w-xs text-[13.5px] leading-relaxed">
            {tx("Learn → Build → Launch → Earn → Scale. A connected path from skills to verified income for Bangladeshi entrepreneurs.", "শিখুন → গড়ুন → চালু করুন → আয় করুন → বড় হোন। বাংলাদেশি উদ্যোক্তাদের দক্ষতা থেকে যাচাইকৃত আয়ের সংযুক্ত পথ।")}
          </p>
          <p className="mt-4 text-[12px] text-white/45">{tx("Prototype for review. Brand, figures and policies are working assumptions, not approved.", "পর্যালোচনার জন্য প্রোটোটাইপ। ব্র্যান্ড, পরিসংখ্যান ও নীতি কার্যকরী অনুমান, অনুমোদিত নয়।")}</p>
        </div>
        {cols.map((c) => (
          <div key={c.t}>
            <p className="text-[12px] font-semibold tracking-[0.08em] text-white uppercase">{c.t}</p>
            <ul className="mt-4 space-y-2.5 text-[13.5px]">
              {c.l.map(([h, t]) => (
                <li key={h}>
                  <Link href={h} className="transition-colors hover:text-white">
                    {t}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 py-5 text-center text-[12px] text-white/45">© 2026 UddoyktaHub (eHut Limited) · {tx("DEMO prototype · BDT · Asia/Dhaka", "ডেমো প্রোটোটাইপ · টাকা · এশিয়া/ঢাকা")}</div>
    </footer>
  );
}
