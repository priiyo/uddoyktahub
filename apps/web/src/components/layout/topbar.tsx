"use client";
import { useServerNotifications } from "@/hooks/use-server-notifications";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as Pop from "@radix-ui/react-popover";
import * as D from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { Bell, CheckCheck, Home, CornerDownLeft, Languages, LogOut, RotateCcw, Search, Settings, User as UserIcon, UserRoundCog } from "lucide-react";
import { useApp } from "@/store";
import { useSession } from "@/hooks/use-session";
import { useI18n } from "@/i18n";
import { NAV, SHARED_NAV } from "@/lib/nav";
import { useFlagFilter } from "@/hooks/use-flag";
import { ROLES } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { Sheet, Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DemoBadge } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { Logo } from "@/components/shared/logo";
import { NavList } from "./sidebar";
import { Dock, type DockItem } from "./dock";
import { AiMark } from "@/components/shared/ai-mark";
import { useScrolled } from "@/hooks/use-scrolled";
import { WorkspaceSwitcher } from "./workspace-switcher";
import { audit } from "@/services/core";
import { isLive } from "@/services/academy";

export function LangToggle({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const lang = useApp((s) => s.lang);
  const setLang = useApp((s) => s.setLang);
  return (
    <button
      onClick={() => setLang(lang === "en" ? "bn" : "en")}
      className={cn("relative inline-flex h-8 items-center gap-0.5 rounded-full border p-0.5 text-[12px] font-semibold", tone === "dark" ? "border-white/20 bg-white/10 text-white" : "border-line bg-surface shadow-xs", className)}
      aria-label={lang === "en" ? "বাংলায় দেখুন" : "Switch to English"}
    >
      <Languages className={cn("mx-1 h-3.5 w-3.5 max-[400px]:hidden", tone === "dark" ? "text-white/75" : "text-ink-400")} aria-hidden />
      {(["en", "bn"] as const).map((l) => (
        <span key={l} className={cn("relative flex h-6.5 items-center rounded-full px-2 transition-colors", lang === l ? (tone === "dark" ? "text-night-900" : "text-white") : tone === "dark" ? "text-white/85" : "text-ink-600")}>
          {lang === l && <motion.span layoutId={`lang-pill-${tone}`} className={cn("absolute inset-0 rounded-full", tone === "dark" ? "bg-lime-300" : "bg-brand-600")} transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
          <span className="relative">{l === "en" ? "EN" : "বাং"}</span>
        </span>
      ))}
    </button>
  );
}

function NotificationsBell() {
  const { tx, L, rel } = useI18n();
  const userId = useApp((s) => s.session.userId);
  const all = useApp((s) => s.notifications);
  const patch = useApp((s) => s.patch);
  const setDb = useApp((s) => s.setDb);
  const router = useRouter();
  const mine = all.filter((n) => n.userId === userId);
  const server = useServerNotifications();
  const unread = mine.filter((n) => !n.read).length + server.unread;
  const [open, setOpen] = useState(false);
  return (
    <Pop.Root open={open} onOpenChange={setOpen}>
      <Pop.Trigger asChild>
        <button className="relative flex h-8.5 w-8.5 items-center justify-center rounded-md text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900" aria-label={tx(`Notifications, ${unread} unread`, `নোটিফিকেশন, ${unread}টি অপঠিত`)}>
          <motion.span key={unread} animate={unread ? { rotate: [0, -14, 12, -8, 0] } : {}} transition={{ duration: 0.6 }}>
            <Bell className="h-4.5 w-4.5" />
          </motion.span>
          <AnimatePresence>
            {unread > 0 && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-bold text-white ring-2 ring-canvas">
                {unread}
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </Pop.Trigger>
      <Pop.Portal>
        <Pop.Content align="end" sideOffset={8} collisionPadding={8} asChild>
          <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.16 }} className="z-50 w-[360px] max-w-[calc(100vw-16px)] overflow-hidden rounded-xl border border-line bg-surface shadow-overlay">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="text-sm font-semibold">{tx("Notifications", "নোটিফিকেশন")}</p>
              <button
                className="inline-flex items-center gap-1 text-[12px] font-medium text-brand-600 hover:text-brand-700 disabled:opacity-40"
                disabled={!unread}
                onClick={() => {
                  setDb({ notifications: all.map((n) => (n.userId === userId ? { ...n, read: true } : n)) });
                  server.markRead();
                }}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {tx("Mark all read", "সব পঠিত")}
              </button>
            </div>
            <ul className="scrollbar-thin max-h-[380px] overflow-y-auto">
              {server.items.length > 0 && (
                <li className="border-b border-line bg-brand-50/40" data-testid="server-notifications">
                  <p className="px-4 pt-2.5 text-[11px] font-semibold tracking-[0.04em] text-brand-700 uppercase">{tx("From the server (DEMO)", "সার্ভার থেকে (ডেমো)")}</p>
                  <ul>
                    {server.items.slice(0, 5).map((n) => (
                      <li key={n.id}>
                        <button className="flex w-full gap-3 px-4 py-2.5 text-left transition-colors hover:bg-ink-50" onClick={() => server.markRead([n.id])}>
                          <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-brand-500")} />
                          <span className="min-w-0">
                            <span className="block text-[13px] font-medium text-ink-900">{n.title}</span>
                            <span className="mt-0.5 block text-[11px] text-ink-400">{rel(n.at)}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </li>
              )}
              {mine.length === 0 && server.items.length === 0 && <li className="px-4 py-10 text-center text-[13px] text-ink-500">{tx("You're all caught up.", "সব দেখা হয়ে গেছে।")}</li>}
              {mine.slice(0, 12).map((n) => (
                <li key={n.id}>
                  <button
                    className="flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-ink-50"
                    onClick={() => {
                      patch("notifications", n.id, { read: true });
                      setOpen(false);
                      if (n.href) router.push(n.href);
                    }}
                  >
                    <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-brand-500")} />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-ink-900">{L(n.title)}</span>
                      <span className="block text-[12.5px] leading-snug text-ink-500">{L(n.body)}</span>
                      <span className="mt-1 block text-[11px] text-ink-400">{rel(n.createdAt)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <Link href="/app/notifications" onClick={() => setOpen(false)} className="block border-t border-line px-4 py-2.5 text-center text-[12.5px] font-medium text-ink-600 hover:bg-ink-50">
              {tx("View all & preferences", "সব দেখুন ও পছন্দ")}
            </Link>
          </motion.div>
        </Pop.Content>
      </Pop.Portal>
    </Pop.Root>
  );
}

/** ⌘K command palette: jump to pages, listings, courses and orders. */
function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const { tx, L } = useI18n();
  const router = useRouter();
  const { role } = useSession();
  const listings = useApp((s) => s.listings);
  const courses = useApp((s) => s.courses);
  const orders = useApp((s) => s.orders);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  const showFlag = useFlagFilter();
  const results = useMemo(() => {
    const pages = role && role !== "VIS" ? [...NAV[role].flatMap((s) => s.items), ...SHARED_NAV].filter((p) => showFlag(p.href)).map((p) => ({ group: tx("Pages", "পাতা"), label: L(p.label), href: p.href })) : [];
    const ls = listings.filter((l) => l.status === "published").map((l) => ({ group: tx("Marketplace", "মার্কেটপ্লেস"), label: L(l.title), href: `/app/marketplace/${l.slug}` }));
    const cs = courses.filter(isLive).map((c) => ({ group: tx("Courses", "কোর্স"), label: L(c.title), href: `/app/courses/${c.slug}` }));
    const os = orders.map((o) => ({ group: tx("Orders", "অর্ডার"), label: `${o.code} · ${L(o.title)}`, href: `/app/orders/${o.id}` }));
    const all = [...pages, ...ls, ...cs, ...os];
    const s = q.trim().toLowerCase();
    return (s ? all.filter((r) => r.label.toLowerCase().includes(s)) : pages).slice(0, 9);
  }, [q, role, listings, courses, orders, L, tx, showFlag]);
  function go(href: string) {
    setOpen(false);
    setQ("");
    router.push(href);
  }
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="hidden h-8.5 w-64 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-[13px] text-ink-400 shadow-xs transition-colors hover:border-line-strong lg:flex"
      >
        <Search className="h-4 w-4" />
        <span className="flex-1 text-left">{tx("Search or jump to…", "খুঁজুন বা যান…")}</span>
        <kbd className="rounded border border-line bg-ink-50 px-1.5 text-[10.5px] font-medium text-ink-500">Ctrl K</kbd>
      </button>
      <button onClick={() => setOpen(true)} className="flex h-8.5 w-8.5 items-center justify-center rounded-md text-ink-500 hover:bg-ink-100 lg:hidden" aria-label={tx("Search", "খুঁজুন")}>
        <Search className="h-4.5 w-4.5" />
      </button>
      <D.Root open={open} onOpenChange={setOpen}>
        <AnimatePresence>
          {open && (
            <D.Portal forceMount>
              <D.Overlay asChild forceMount>
                <motion.div className="fixed inset-0 z-50 bg-ink-900/30 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
              </D.Overlay>
              <D.Content asChild forceMount>
                <motion.div initial={{ opacity: 0, scale: 0.97, y: -8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ type: "spring", stiffness: 500, damping: 36 }} className="fixed inset-x-3 top-[12vh] z-50 mx-auto max-w-[560px] overflow-hidden rounded-xl border border-line bg-surface shadow-overlay">
                  <D.Title className="sr-only">{tx("Search", "খুঁজুন")}</D.Title>
                  <D.Description className="sr-only">{tx("Search pages, listings, courses and orders", "পাতা, লিস্টিং, কোর্স ও অর্ডার খুঁজুন")}</D.Description>
                  <div className="flex items-center gap-2.5 border-b border-line px-4">
                    <Search className="h-4.5 w-4.5 text-ink-400" />
                    <input
                      autoFocus
                      value={q}
                      onChange={(e) => {
                        setQ(e.target.value);
                        setIdx(0);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown") setIdx((i) => Math.min(results.length - 1, i + 1));
                        if (e.key === "ArrowUp") setIdx((i) => Math.max(0, i - 1));
                        if (e.key === "Enter" && results[idx]) go(results[idx].href);
                      }}
                      placeholder={tx("Search pages, services, courses, orders…", "পাতা, সেবা, কোর্স, অর্ডার খুঁজুন…")}
                      className="h-13 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-400"
                      aria-label={tx("Search", "খুঁজুন")}
                    />
                  </div>
                  <ul className="max-h-[360px] overflow-y-auto p-1.5">
                    {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-ink-500">{tx("No results", "কোনো ফলাফল নেই")}</li>}
                    {results.map((r, i) => (
                      <li key={r.href + i}>
                        <button onMouseEnter={() => setIdx(i)} onClick={() => go(r.href)} className={cn("flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-[13.5px]", i === idx ? "bg-brand-50 text-brand-800" : "text-ink-700")}>
                          <span className="w-24 shrink-0 text-[11px] font-medium text-ink-400">{r.group}</span>
                          <span className="min-w-0 flex-1 truncate">{r.label}</span>
                          {i === idx && <CornerDownLeft className="h-3.5 w-3.5 text-brand-600" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </D.Content>
            </D.Portal>
          )}
        </AnimatePresence>
      </D.Root>
    </>
  );
}

function UserMenu() {
  const { user, role } = useSession();
  const { tx, L, lang } = useI18n();
  const signOut = useApp((s) => s.signOut);
  const resetDemo = useApp((s) => s.resetDemo);
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  if (!user) return null;
  return (
    <>
      <Menu>
        <MenuTrigger asChild>
          <button className="flex items-center gap-2 rounded-full p-0.5 pr-0.5 transition-colors hover:bg-ink-100 sm:pr-2" aria-label={tx("Account menu", "অ্যাকাউন্ট মেনু")}>
            <Avatar src={user.photo} name={user.name} hue={user.avatarHue} size={30} />
            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-[12.5px] font-semibold text-ink-900">{lang === "bn" ? user.nameBn : user.name}</span>
              <span className="block text-[11px] text-ink-500">{role && L(ROLES[role].short)}</span>
            </span>
          </button>
        </MenuTrigger>
        <MenuContent className="w-[250px]">
          <MenuLabel>{user.email}</MenuLabel>
          <MenuItem icon={<UserIcon />} onSelect={() => router.push("/app/account")}>
            {tx("Profile & security", "প্রোফাইল ও নিরাপত্তা")}
          </MenuItem>
          <MenuItem icon={<Settings />} onSelect={() => router.push("/app/notifications")}>
            {tx("Notification preferences", "নোটিফিকেশন পছন্দ")}
          </MenuItem>
          <MenuItem icon={<UserRoundCog />} onSelect={() => router.push("/login")}>
            {tx("Switch demo persona", "ডেমো পারসোনা পরিবর্তন")}
          </MenuItem>
          <MenuSeparator />
          <MenuItem icon={<RotateCcw />} onSelect={() => setConfirm(true)}>
            {tx("Reset demo data", "ডেমো ডেটা রিসেট")}
          </MenuItem>
          <MenuItem
            icon={<LogOut />}
            danger
            onSelect={() => {
              audit("auth.logout", "session", user.id);
              signOut();
              toast.info(tx("Signed out", "সাইন আউট হয়েছে"));
              router.push("/");
            }}
          >
            {tx("Sign out", "সাইন আউট")}
          </MenuItem>
        </MenuContent>
      </Menu>
      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        size="sm"
        title={tx("Reset all demo data?", "সব ডেমো ডেটা রিসেট করবেন?")}
        description={tx("Every change you made in this browser (orders, RFQs, progress…) returns to the original sample data. You stay signed in.", "এই ব্রাউজারে করা সব পরিবর্তন (অর্ডার, আরএফকিউ, অগ্রগতি…) মূল নমুনা ডেটায় ফিরে যাবে। আপনি সাইন ইন থাকবেন।")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {tx("Cancel", "বাতিল")}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                resetDemo();
                setConfirm(false);
                toast.success(tx("Demo data reset", "ডেমো ডেটা রিসেট হয়েছে"), undefined, true);
              }}
            >
              {tx("Reset data", "রিসেট করুন")}
            </Button>
          </>
        }
      />
    </>
  );
}

/** Short dock label: "Programmes & cohorts" -> "Programmes", "Business Studio" -> "Studio". */
function shortLabel(t: string) {
  const a = t.split(" & ")[0].split(" ও ")[0].trim();
  if (a.length <= 12) return a;
  const w = a.split(" ");
  const last = w[w.length - 1];
  return last.charAt(0).toUpperCase() + last.slice(1);
}

const AiMarkLime = ({ className }: { className?: string }) => <AiMark dark className={className} />;

/** G4 bottom dock for the workspace on phones/tablets: Home, two key areas for the role, inbox, menu. */
function AppDock({ onMenu }: { onMenu: () => void }) {
  const { tx, L } = useI18n();
  const pathname = usePathname();
  const { role } = useSession();
  const show = useFlagFilter();
  const userId = useApp((s) => s.session.userId);
  const unread = useApp((s) => s.notifications.filter((n) => n.userId === userId && !n.read).length);
  if (!role || role === "VIS") return null;
  const sections = NAV[role].map((x) => ({ ...x, items: x.items.filter((it) => show(it.href)) })).filter((x) => x.items.length > 0);
  const home = sections[0]?.items[0];
  const picks = sections.slice(1).map((x) => x.items[0]).filter((it) => it && it.href !== home?.href).slice(0, 2);
  const on = (href: string, exact?: boolean) => pathname === href || (!exact && pathname.startsWith(href + "/"));
  // Learners get the assistant in the middle of the dock (Boss, 08 Dec: keep AI up front for learners).
  const ai = role === "ENT" && show("/app/assistant");
  const mid = ai ? [picks[0], { href: "/app/assistant", label: tx("Ask AI", "এআই"), icon: on("/app/assistant") ? AiMark : AiMarkLime }].filter(Boolean) as typeof picks : picks;
  const items: DockItem[] = [
    ...(home ? [{ href: home.href, label: tx("Home", "হোম"), icon: Home, on: on(home.href, true) }] : []),
    ...mid.map((it) => ({ href: it.href, label: typeof it.label === "string" ? it.label : shortLabel(L(it.label)), icon: it.icon, on: on(it.href, "exact" in it ? it.exact : false), ai: it.href === "/app/assistant" })),
    { href: "/app/notifications", label: tx("Inbox", "ইনবক্স"), icon: Bell, on: on("/app/notifications"), badge: unread },
  ];
  return <Dock items={items} onMenu={onMenu} menuLabel={tx("Menu", "মেনু")} menuAria={tx("Open menu", "মেনু খুলুন")} ariaLabel={tx("Quick navigation", "দ্রুত নেভিগেশন")} />;
}

export function Topbar() {
  const [mobile, setMobile] = useState(false);
  const { tx } = useI18n();
  const scrolled = useScrolled();
  return (
    <>
      {/* G1 in the workspace: light glass bar floating inside the content column (light pages need dark text). */}
      <header className="pointer-events-none sticky top-0 z-30 px-2.5 pt-[calc(8px+env(safe-area-inset-top,0px))] sm:px-4 lg:px-6 lg:pt-3">
        <div data-scrolled={scrolled} className="glass-light pointer-events-auto flex h-12 items-center gap-2 rounded-2xl px-2 sm:px-3 lg:h-14 lg:rounded-full lg:px-3">
          <Link href="/" className="pl-1 lg:hidden" aria-label="UddoyktaHub">
            <Logo className="[&_svg]:h-7 [&_svg]:w-7 max-[420px]:[&>span:last-child]:hidden" />
          </Link>
          <div className="hidden lg:block">
            <CommandPalette />
          </div>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <div className="lg:hidden">
              <CommandPalette />
            </div>
            <span className="hidden sm:inline-flex">
              <DemoBadge />
            </span>
            <LangToggle />
            <span className="hidden lg:inline-flex">
              <NotificationsBell />
            </span>
            <UserMenu />
          </div>
        </div>
      </header>
      <AppDock onMenu={() => setMobile(true)} />
      <Sheet open={mobile} onOpenChange={setMobile} title={tx("Navigation", "নেভিগেশন")}>
        <div className="flex h-14 items-center px-4">
          <Logo />
        </div>
        <div className="px-3 pb-3">
          <WorkspaceSwitcher />
        </div>
        <div className="px-3 pb-6">
          <NavList onNavigate={() => setMobile(false)} />
        </div>
      </Sheet>
    </>
  );
}
