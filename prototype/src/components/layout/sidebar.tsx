"use client";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NAV, SHARED_NAV, type NavItem } from "@/lib/nav";
import { useSession } from "@/hooks/use-session";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { MODULE_ACCENT, moduleOf } from "@/lib/modules";
import { Logo, LogoMark } from "@/components/shared/logo";
import { Tooltip } from "@/components/ui/tooltip";
import { WorkspaceSwitcher } from "./workspace-switcher";

export function isActive(pathname: string, item: NavItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(item.href + "/");
}

export function NavList({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const { role } = useSession();
  const pathname = usePathname();
  const { L } = useI18n();
  const notifications = useApp((s) => s.notifications);
  const userId = useApp((s) => s.session.userId);
  const unread = notifications.filter((n) => n.userId === userId && !n.read).length;
  if (!role || role === "VIS") return null;
  const sections = NAV[role];
  // Pick the single most specific active item so nested routes don't light up two entries.
  const all = [...sections.flatMap((s) => s.items), ...SHARED_NAV];
  const active = all.filter((it) => isActive(pathname, it)).sort((a, b) => b.href.length - a.href.length)[0];

  const renderItem = (it: NavItem) => {
    const on = active?.href === it.href;
    const Icon = it.icon;
    const mod = moduleOf(it.href);
    const acc = mod ? MODULE_ACCENT[mod] : null;
    const badge = it.href === "/app/notifications" && unread > 0 ? unread : null;
    const link = (
      <Link
        href={it.href}
        onClick={onNavigate}
        aria-current={on ? "page" : undefined}
        className={cn(
          "group relative flex h-8.5 items-center gap-2.5 rounded-md px-2.5 text-[13.5px] font-medium transition-colors duration-150",
          on ? "text-ink-900" : "text-ink-600 hover:bg-ink-100/60 hover:text-ink-900",
          collapsed && "justify-center px-0",
        )}
      >
        {on && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-md border border-line bg-surface shadow-xs" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
        {on && <span className={cn("absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full", acc ? acc.bar : "bg-brand-600")} aria-hidden />}
        <Icon className={cn("relative h-4 w-4 shrink-0", acc ? cn(acc.text, !on && "opacity-80 group-hover:opacity-100") : on ? "text-brand-600" : "text-ink-400 group-hover:text-ink-600")} aria-hidden />
        {!collapsed && <span className="relative min-w-0 flex-1 truncate">{L(it.label)}</span>}
        {!collapsed && it.dash && <span className="relative rounded bg-ink-100 px-1 text-[10px] font-semibold text-ink-500 tabular">{it.dash}</span>}
        <PendingDot />
        {badge && (
          <span className={cn("relative flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-brand-600 px-1 text-[10.5px] font-semibold text-white", collapsed && "absolute -top-0.5 right-1")}>{badge}</span>
        )}
      </Link>
    );
    return (
      <li key={it.href}>
        {collapsed ? (
          <Tooltip content={L(it.label)} side="right">
            {link}
          </Tooltip>
        ) : (
          link
        )}
      </li>
    );
  };

  return (
    <nav aria-label="Workspace" className="space-y-5">
      {sections.map((sec, si) => (
        <div key={si}>
          {sec.title && !collapsed && <p className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-[0.06em] text-ink-400 uppercase">{L(sec.title)}</p>}
          {sec.title && collapsed && si > 0 && <div className="mx-3 mb-2 h-px bg-line" />}
          <ul className="space-y-0.5">{sec.items.map(renderItem)}</ul>
        </div>
      ))}
      <div>
        {!collapsed ? <div className="mx-2.5 mb-2 h-px bg-line" /> : <div className="mx-3 mb-2 h-px bg-line" />}
        <ul className="space-y-0.5">{SHARED_NAV.map(renderItem)}</ul>
      </div>
    </nav>
  );
}

export function Sidebar() {
  const collapsed = useApp((s) => s.sidebarCollapsed);
  const toggle = useApp((s) => s.toggleSidebar);
  const { tx } = useI18n();
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 68 : 256 }}
      transition={{ type: "spring", stiffness: 400, damping: 40 }}
      className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-[#f3f3ef] lg:flex"
    >
      <div className={cn("flex h-14 items-center px-4", collapsed ? "justify-center px-0" : "justify-between")}>
        <Link href="/" aria-label="UddoyktaHub home">
          {collapsed ? <LogoMark size={28} /> : <Logo />}
        </Link>
        {!collapsed && (
          <button onClick={toggle} className="rounded-md p-1.5 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700" aria-label={tx("Collapse sidebar", "সাইডবার ছোট করুন")}>
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className={cn("px-3 pb-3", collapsed && "px-2")}>
        <WorkspaceSwitcher collapsed={collapsed} />
      </div>
      <div className={cn("scrollbar-thin flex-1 overflow-y-auto px-3 pb-4", collapsed && "px-2")}>
        <NavList collapsed={collapsed} />
      </div>
      <div className={cn("border-t border-line p-3", collapsed && "p-2")}>
        {collapsed ? (
          <button onClick={toggle} className="flex w-full justify-center rounded-md p-2 text-ink-400 hover:bg-ink-100 hover:text-ink-700" aria-label={tx("Expand sidebar", "সাইডবার বড় করুন")}>
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        ) : (
          <div className="demo-stripes rounded-md border border-gold-200 bg-gold-50 px-3 py-2 text-[11.5px] leading-snug text-gold-700">
            <span className="font-bold tracking-wide">DEMO</span> · {tx("Sample data. Payments, SMS and email are simulated.", "নমুনা ডেটা। পেমেন্ট, এসএমএস ও ইমেইল অনুকরণ করা।")}
          </div>
        )}
      </div>
    </motion.aside>
  );
}

/** Shows the clicked item is opening, so a slow network never feels like a dead click. */
function PendingDot() {
  const { pending } = useLinkStatus();
  return pending ? <span className="nav-pending relative h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" aria-hidden /> : null;
}
