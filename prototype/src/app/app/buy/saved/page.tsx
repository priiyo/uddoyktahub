"use client";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { ListingCard } from "@/components/shared/cards";
import { EmptyState } from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";

/** M-04 Saved services (wishlist, FR-MKT-008). Unavailable listings stay visible with a note. */
export default function SavedServices() {
  const { tx, L, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  if (!user) return null;
  const ids = st.wishlist[user.id] ?? [];
  const items = ids.map((id) => st.listings.find((l) => l.id === id)).filter((l): l is NonNullable<typeof l> => !!l);
  const live = items.filter((l) => l.status === "published");
  const gone = items.filter((l) => l.status !== "published");
  const clear = () => { st.setDb({ wishlist: { ...st.wishlist, [user.id]: [] } }); audit("wishlist.clear", "user", user.id); toast.success(tx("Saved list cleared", "সংরক্ষিত তালিকা খালি")); };
  return (
    <div>
      <PageHeader title={tx("Saved", "সংরক্ষিত")} subtitle={tx(`${items.length} services you bookmarked`, `${num(items.length)}টি বুকমার্ক করা সেবা`)} actions={items.length > 0 && <Button variant="ghost" onClick={clear}><Trash2 className="h-4 w-4" />{tx("Clear all", "সব মুছুন")}</Button>} />
      {items.length === 0 ? <EmptyState kind="search" title={tx("Nothing saved yet", "এখনো কিছু সংরক্ষিত নেই")} body={tx("Tap the heart on any service to keep it here.", "যেকোনো সেবার হার্টে চাপ দিয়ে এখানে রাখুন।")} action={<Link href="/marketplace"><Button size="sm">{tx("Browse marketplace", "মার্কেটপ্লেস দেখুন")}</Button></Link>} /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{live.map((l) => <ListingCard key={l.id} l={l} />)}</div>
          {gone.length > 0 && <div className="mt-6"><p className="mb-2 text-[13px] font-semibold text-ink-700">{tx("No longer available", "আর পাওয়া যাচ্ছে না")}</p><ul className="divide-y divide-line rounded-lg border border-line bg-surface">{gone.map((l) => <li key={l.id} className="flex items-center gap-3 px-4 py-2.5 text-[13px]"><span className="flex-1 text-ink-600">{L(l.title)}</span><Button size="sm" variant="ghost" onClick={() => st.setDb({ wishlist: { ...st.wishlist, [user.id]: ids.filter((x) => x !== l.id) } })}>{tx("Remove", "সরান")}</Button></li>)}</ul></div>}
        </>
      )}
    </div>
  );
}
