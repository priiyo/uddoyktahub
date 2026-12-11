"use client";
import Link from "next/link";
import { ArrowRight, Heart, Trash2 } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { EntHero, Panel, ghostOnDark } from "@/components/ent/kit";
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
  const more = st.listings.filter((l) => l.status === "published" && !ids.includes(l.id) && l.sellerId !== user.id).sort((a, b) => b.rating - a.rating).slice(0, 4);
  const clear = () => { st.setDb({ wishlist: { ...st.wishlist, [user.id]: [] } }); audit("wishlist.clear", "user", user.id); toast.success(tx("Saved list cleared", "সংরক্ষিত তালিকা খালি")); };
  return (
    <div>
      <EntHero
        eyebrow={tx("Saved", "সংরক্ষিত")}
        title={items.length ? tx(`${items.length} saved service${items.length === 1 ? "" : "s"}`, `${num(items.length)}টি সংরক্ষিত সেবা`) : tx("Keep services you like here", "পছন্দের সেবা এখানে রাখুন")}
        sub={tx("Tap the heart on any service to keep it here and compare later.", "যেকোনো সেবার হার্টে চাপ দিয়ে এখানে রাখুন, পরে তুলনা করুন।")}
        actions={<><Link href="/app/marketplace"><Button variant="lime">{tx("Browse marketplace", "মার্কেটপ্লেস দেখুন")}<ArrowRight className="h-4 w-4" /></Button></Link>{items.length > 0 && <Button variant="ghost" className={ghostOnDark} onClick={clear}><Trash2 className="h-4 w-4" />{tx("Clear all", "সব মুছুন")}</Button>}</>}
        art={<div className="hidden justify-end lg:flex"><span className="card-bob flex h-24 w-24 items-center justify-center rounded-[28px] border border-white/10 bg-white/[0.05]"><Heart className="h-10 w-10 fill-lime-300 text-lime-300" /></span></div>}
      />
      {items.length === 0 ? <EmptyState kind="search" title={tx("Nothing saved yet", "এখনো কিছু সংরক্ষিত নেই")} body={tx("Tap the heart on any service to keep it here.", "যেকোনো সেবার হার্টে চাপ দিয়ে এখানে রাখুন।")} action={<Link href="/app/marketplace"><Button size="sm">{tx("Browse marketplace", "মার্কেটপ্লেস দেখুন")}</Button></Link>} /> : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{live.map((l) => <ListingCard key={l.id} l={l} />)}</div>
          {gone.length > 0 && <div className="mt-6"><p className="mb-2 text-[13px] font-semibold text-ink-700">{tx("No longer available", "আর পাওয়া যাচ্ছে না")}</p><ul className="divide-y divide-line rounded-lg border border-line bg-surface">{gone.map((l) => <li key={l.id} className="flex items-center gap-3 px-4 py-2.5 text-[13px]"><span className="flex-1 text-ink-600">{L(l.title)}</span><Button size="sm" variant="ghost" onClick={() => st.setDb({ wishlist: { ...st.wishlist, [user.id]: ids.filter((x) => x !== l.id) } })}>{tx("Remove", "সরান")}</Button></li>)}</ul></div>}
        </>
      )}
      {more.length > 0 && (
        <Panel className="mt-6" icon="spark" tone="#c27a12" title={tx("You might also like", "আপনার ভালো লাগতে পারে")} sub={tx("Popular services you haven't saved yet", "জনপ্রিয় সেবা যা এখনো সংরক্ষণ করেননি")} action={<Link href="/app/marketplace" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("See all", "সব দেখুন")}</Link>}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{more.map((l) => <ListingCard key={l.id} l={l} />)}</div>
        </Panel>
      )}
    </div>
  );
}
