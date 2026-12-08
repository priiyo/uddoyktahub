"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight, GraduationCap, House, LayoutDashboard, LogIn, Store } from "lucide-react";
import { useScrolled } from "@/hooks/use-scrolled";
import { Dock } from "./dock";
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
  const scrolled = useScrolled();
  const [open, setOpen] = useState(false);
  const links = [
    { href: "/programmes", label: tx("Academy", "একাডেমি") },
    { href: "/marketplace", label: tx("Marketplace", "মার্কেটপ্লেস") },
    { href: "/institutions", label: tx("For institutions", "প্রতিষ্ঠানের জন্য") },
    { href: "/plans", label: tx("Pricing", "মূল্য") },
    { href: "/help", label: tx("Help", "সহায়তা") },
  ];
  const signedIn = hydrated && user;
  const isOn = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/"));
  return (
    <div className="pub-shell flex min-h-dvh flex-col bg-canvas">
      {/* G1: floating glass pill (desktop) / slim glass bar (mobile). On the landing page it floats over the dark hero. */}
      <header className="pub-header pointer-events-none sticky top-0 z-40 px-3 pt-[calc(10px+env(safe-area-inset-top,0px))] sm:px-4 lg:pt-[calc(14px+env(safe-area-inset-top,0px))]">
        <div data-scrolled={scrolled} className="glass-dark pointer-events-auto mx-auto flex h-12 max-w-[1180px] items-center gap-3 rounded-2xl pr-2 pl-3 text-white lg:h-[60px] lg:gap-4 lg:rounded-full lg:pr-2.5 lg:pl-5">
          <Link href="/" aria-label="UddoyktaHub home" className="shrink-0 rounded-md focus-visible:outline-lime-300">
            <Logo light className="max-[359px]:[&>span]:hidden [&_svg]:h-7 [&_svg]:w-7 lg:[&_svg]:h-[30px] lg:[&_svg]:w-[30px]" />
          </Link>
          <nav className="mx-auto hidden items-center gap-0.5 lg:flex" aria-label="Main">
            {links.map((l) => {
              const on = isOn(l.href);
              return (
                <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined} className={cn("relative rounded-full px-3.5 py-2 text-[14px] font-medium transition-colors focus-visible:outline-lime-300 xl:px-4", on ? "text-white" : "text-white/85 hover:bg-white/10 hover:text-white")}>
                  {on && <motion.span layoutId="pub-nav" className="absolute inset-0 rounded-full bg-white/[0.16] ring-1 ring-white/20 ring-inset" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                  <span className="relative">{l.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-1.5 lg:ml-0 lg:gap-2">
            <LangToggle tone="dark" />
            {signedIn ? (
              <Link href={role ? ROLES[role].home : "/app"} className="hidden rounded-full lg:block">
                <Button size="sm" variant="lime" className="h-10 rounded-full px-4" aria-label={tx("Open workspace", "ওয়ার্কস্পেস খুলুন")}>
                  {tx("Open workspace", "ওয়ার্কস্পেস খুলুন")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login" className="hidden rounded-full lg:block">
                  <Button variant="ghost" size="sm" className="h-10 rounded-full px-4 text-white hover:bg-white/10 hover:text-white">
                    {tx("Sign in", "সাইন ইন")}
                  </Button>
                </Link>
                <Link href="/register" className="rounded-full">
                  <Button size="sm" variant="lime" className="h-8 rounded-full px-2.5 text-[12.5px] min-[400px]:px-3 lg:h-10 lg:px-4 lg:text-[13.5px]">
                    {tx("Get started", "শুরু করুন")}
                    <ArrowRight className="hidden h-3.5 w-3.5 lg:block" />
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <PublicDock onMenu={() => setOpen(true)} isOn={isOn} workspace={signedIn ? (role ? ROLES[role].home : "/app") : null} />
      <Sheet open={open} onOpenChange={setOpen} title="Menu" side="right">
        <div className="p-5">
          <Logo />
          <nav className="mt-6 flex flex-col gap-1">
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} aria-current={isOn(l.href) ? "page" : undefined} className={cn("rounded-lg px-3 py-2.5 text-[15px] font-medium hover:bg-ink-100", isOn(l.href) ? "bg-brand-50 text-brand-800" : "text-ink-800")}>
                {l.label}
              </Link>
            ))}
          </nav>
          {signedIn ? (
            <Link href={role ? ROLES[role].home : "/app"} onClick={() => setOpen(false)} className="mt-6 block">
              <Button className="w-full">{tx("Open workspace", "ওয়ার্কস্পেস খুলুন")}</Button>
            </Link>
          ) : (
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
      <main id="main" className="relative isolate flex-1 bg-canvas">
        {children}
      </main>
      <Footer />
      {/* Reserve room so the footer's last line is never hidden behind the mobile dock. */}
      <div className="dock-spacer bg-night-950 lg:hidden" aria-hidden />
    </div>
  );
}

/** G4: glass bottom dock for phones and tablets (below lg). */
function PublicDock({ onMenu, isOn, workspace }: { onMenu: () => void; isOn: (h: string) => boolean; workspace: string | null }) {
  const { tx } = useI18n();
  const items = [
    { href: "/", label: tx("Home", "হোম"), icon: House },
    { href: "/programmes", label: tx("Academy", "একাডেমি"), icon: GraduationCap },
    { href: "/marketplace", label: tx("Market", "মার্কেট"), icon: Store },
    workspace ? { href: workspace, label: tx("Workspace", "ওয়ার্কস্পেস"), icon: LayoutDashboard } : { href: "/login", label: tx("Sign in", "সাইন ইন"), icon: LogIn },
  ];
  return <Dock items={items.map((it) => ({ ...it, on: isOn(it.href) }))} onMenu={onMenu} menuLabel={tx("Menu", "মেনু")} menuAria={tx("Open menu", "মেনু খুলুন")} />;
}

function Footer() {
  const { tx } = useI18n();
  const p = usePathname();
  const dark = p === "/";
  const cols = [
    { t: tx("Platform", "প্ল্যাটফর্ম"), l: [["/programmes", tx("Academy", "একাডেমি")], ["/marketplace", tx("Marketplace", "মার্কেটপ্লেস")], ["/plans", tx("Plans", "প্ল্যান")], ["/verify-certificate", tx("Verify a certificate", "সনদ যাচাই")]] },
    { t: tx("For partners", "অংশীদারদের জন্য"), l: [["/institutions", tx("Institutions & sponsors", "প্রতিষ্ঠান ও স্পনসর")], ["/register", tx("Become a seller", "বিক্রেতা হোন")], ["/contact", tx("Contact sales", "বিক্রয় বিভাগে যোগাযোগ")]] },
    { t: tx("Support", "সহায়তা"), l: [["/help", tx("Help centre", "সহায়তা কেন্দ্র")], ["/legal/terms", tx("Terms", "শর্তাবলি")], ["/legal/privacy", tx("Privacy", "গোপনীয়তা")], ["/legal/refunds", tx("Refund policy", "রিফান্ড নীতি")]] },
  ];
  return (
    <footer className={cn("border-t border-white/10 bg-night-950 text-white/70", dark ? "mt-0 pt-16" : "mt-20")}>
      <div className="mx-auto grid grid-cols-1 max-w-[1240px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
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
