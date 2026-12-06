"use client";
import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Bell, BookOpen, CheckCheck, ClipboardList, CreditCard, Package, Settings2, ShieldCheck, Sparkles, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/empty";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { cn } from "@/lib/utils";
import type { Notification } from "@/data/types";

const ICON: Record<Notification["kind"], typeof Bell> = { order: Package, payment: CreditCard, learning: BookOpen, studio: Sparkles, system: Bell, rfq: ClipboardList, mentor: Users, moderation: ShieldCheck };

/** S-02 Notification centre and per-channel preferences (FR-COM-001…003). Email and SMS go to a simulated outbox only. */
export default function Notifications() {
  const { tx, L, rel } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [tab, setTab] = useState<"all" | "unread" | "prefs">("all");
  if (!user) return null;
  const mine = st.notifications.filter((n) => n.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const rows = tab === "unread" ? mine.filter((n) => !n.read) : mine;
  const prefs = st.notificationPrefs[user.id] ?? {};
  const kinds: { k: Notification["kind"]; label: string; locked?: boolean }[] = [
    { k: "order", label: tx("Orders", "অর্ডার") }, { k: "payment", label: tx("Payments and receipts", "পেমেন্ট ও রসিদ"), locked: true }, { k: "learning", label: tx("Learning and cohorts", "শেখা ও ব্যাচ") }, { k: "studio", label: tx("Business Studio", "বিজনেস স্টুডিও") }, { k: "rfq", label: tx("RFQs and quotes", "আরএফকিউ ও কোটেশন") }, { k: "mentor", label: tx("Mentoring", "মেন্টরিং") }, { k: "moderation", label: tx("Reviews and approvals", "পর্যালোচনা ও অনুমোদন") }, { k: "system", label: tx("Account and security", "অ্যাকাউন্ট ও নিরাপত্তা"), locked: true },
  ];
  const get = (k: string) => prefs[k] ?? { inApp: true, email: true, sms: k === "payment" || k === "system" };
  const set = (k: string, ch: "inApp" | "email" | "sms", v: boolean) => { st.setDb({ notificationPrefs: { ...st.notificationPrefs, [user.id]: { ...prefs, [k]: { ...get(k), [ch]: v } } } }); audit("notification.prefs", "user", user.id, { detail: `${k}.${ch}=${v}` }); };
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={tx("Notifications", "নোটিফিকেশন")} actions={tab !== "prefs" && mine.some((n) => !n.read) && <Button variant="secondary" onClick={() => { st.setDb({ notifications: st.notifications.map((n) => (n.userId === user.id ? { ...n, read: true } : n)) }); toast.success(tx("All marked as read", "সব পড়া হয়েছে")); }}><CheckCheck className="h-4 w-4" />{tx("Mark all read", "সব পড়া চিহ্নিত")}</Button>} />
      <Tabs id="nt" value={tab} onChange={setTab} tabs={[{ value: "all", label: tx("All", "সব"), count: mine.length }, { value: "unread", label: tx("Unread", "অপঠিত"), count: mine.filter((n) => !n.read).length }, { value: "prefs", label: tx("Preferences", "পছন্দ") }]} />
      <div className="mt-4">
        {tab === "prefs" ? (
          <Card>
            <div className="grid grid-cols-[1fr_repeat(3,64px)] items-center gap-2 border-b border-line px-5 py-2.5 text-[12px] font-medium text-ink-500"><span><Settings2 className="mr-1 inline h-3.5 w-3.5" />{tx("Topic", "বিষয়")}</span><span className="text-center">{tx("In app", "অ্যাপে")}</span><span className="text-center">{tx("Email", "ইমেইল")}</span><span className="text-center">SMS</span></div>
            {kinds.map(({ k, label, locked }) => (
              <div key={k} className="grid grid-cols-[1fr_repeat(3,64px)] items-center gap-2 border-b border-line px-5 py-3 last:border-0">
                <span className="text-[13.5px] text-ink-900">{label}{locked && <span className="block text-[11.5px] text-ink-400">{tx("Required for security and receipts", "নিরাপত্তা ও রসিদের জন্য প্রয়োজনীয়")}</span>}</span>
                {(["inApp", "email", "sms"] as const).map((ch) => <span key={ch} className="flex justify-center"><Switch size="sm" checked={get(k)[ch]} disabled={locked && ch === "inApp"} onChange={(v) => set(k, ch, v)} label={`${label} ${ch}`} /></span>)}
              </div>
            ))}
            <SimNotice className="m-4">{tx("Email and SMS are never sent in the DEMO. They are written to a simulated outbox that admins can inspect.", "ডেমোতে ইমেইল ও এসএমএস কখনো পাঠানো হয় না। সেগুলো একটি সিমুলেটেড আউটবক্সে লেখা হয়, যা অ্যাডমিন দেখতে পারেন।")}</SimNotice>
          </Card>
        ) : rows.length === 0 ? <EmptyState title={tx("You're all caught up", "সব দেখা হয়ে গেছে")} /> : (
          <Card><ul className="divide-y divide-line">{rows.map((n, i) => { const I = ICON[n.kind] ?? Bell; const body = (
            <div className={cn("flex gap-3 px-5 py-3.5", !n.read && "bg-brand-50/40")}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-600"><I className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1"><p className={cn("text-[13.5px] text-ink-900", !n.read && "font-semibold")}>{L(n.title)}</p><p className="text-[12.5px] text-ink-600">{L(n.body)}</p><p className="mt-0.5 text-[11.5px] text-ink-400">{rel(n.createdAt)}</p></div>
              {!n.read && <span className="mt-2 h-2 w-2 rounded-full bg-brand-600" aria-label={tx("Unread", "অপঠিত")} />}
            </div>);
            return <motion.li key={n.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.02 }}>{n.href ? <Link href={n.href} onClick={() => st.patch("notifications", n.id, { read: true })} className="block hover:bg-ink-50/60">{body}</Link> : <button className="block w-full text-left hover:bg-ink-50/60" onClick={() => st.patch("notifications", n.id, { read: true })}>{body}</button>}</motion.li>; })}</ul></Card>
        )}
      </div>
    </div>
  );
}
