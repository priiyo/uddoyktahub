"use client";
import { Cover } from "@/components/shared/cards";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Pause, Pencil, Play, Plus } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { EntHero, HeroStats } from "@/components/ent/kit";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Tabs } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { newListingDraft, setListingPaused } from "@/services/seller";
import { isServerId, syncMyListings, useServerSync } from "@/services/server-sync";

/** M-02 Seller listings manager (FR-MKT-002/003/006). */
function Inner() {
  const { tx, L, num, bdt, rel } = useI18n();
  const { user, org } = useSession();
  const st = useApp();
  const router = useRouter();
  const sp = useSearchParams();
  const made = useRef(false);
  useServerSync(syncMyListings, [user?.id]);
  const [tab, setTab] = useState<"all" | "published" | "pending" | "draft" | "changes" | "suspended">("all");
  const create = () => { if (!user) return; const l = newListingDraft(user.id, org?.id ?? "o_platform"); router.push(`/app/sell/listings/${l.id}/edit`); };
  useEffect(() => { if (sp.get("new") === "1" && !made.current && user) { made.current = true; create(); } });
  if (!user) return null;
  const mine = st.listings.filter((l) => l.sellerId === user.id);
  const rows = tab === "all" ? mine : mine.filter((l) => l.status === tab);
  const count = (s: string) => mine.filter((l) => l.status === s).length;
  return (
    <div>
      <EntHero
        eyebrow={tx("Listings", "লিস্টিং")}
        title={tx(`${count("published")} live, ${count("pending")} in review`, `${num(count("published"))}টি সক্রিয়, ${num(count("pending"))}টি পর্যালোচনায়`)}
        sub={tx("Create, edit, pause and track the services you sell.", "আপনার সেবা তৈরি, সম্পাদনা, বিরতি ও ট্র্যাক করুন।")}
        actions={<Button variant="lime" onClick={create}><Plus className="h-4 w-4" />{tx("New listing", "নতুন লিস্টিং")}</Button>}
        art={<HeroStats items={[{ l: tx("Live", "সক্রিয়"), v: num(count("published")), accent: true }, { l: tx("Orders so far", "এ পর্যন্ত অর্ডার"), v: num(mine.reduce((a, l) => a + l.orders, 0)) }, { l: tx("From", "শুরু"), v: mine.length ? bdt(Math.min(...mine.flatMap((l) => l.packages.map((p) => p.price)))) : "—" }]} />}
      />
      <Tabs id="lst" value={tab} onChange={setTab} tabs={[{ value: "all", label: tx("All", "সব"), count: mine.length }, { value: "published", label: tx("Live", "সক্রিয়"), count: count("published") }, { value: "pending", label: tx("In review", "পর্যালোচনায়"), count: count("pending") }, { value: "changes", label: tx("Changes asked", "পরিবর্তন চাওয়া"), count: count("changes") }, { value: "draft", label: tx("Drafts", "খসড়া"), count: count("draft") }, { value: "suspended", label: tx("Paused", "বিরতিতে"), count: count("suspended") }]} />
      <div className="mt-4">
        <DataTable rows={rows} onRowClick={(l) => router.push(`/app/sell/listings/${l.id}/edit`)} search={(l) => `${l.title.en} ${l.title.bn} ${l.category}`} exportName="my-listings"
          empty={{ title: tx("No listings here", "এখানে কোনো লিস্টিং নেই"), body: tx("Start from a Business Studio offer or create one from scratch.", "বিজনেস স্টুডিওর অফার থেকে শুরু করুন বা নতুন তৈরি করুন।"), action: <Link href="/app/studio/publish"><Button size="sm" variant="secondary">{tx("Publish from Studio", "স্টুডিও থেকে প্রকাশ")}</Button></Link> }}
          columns={[
            { key: "t", header: tx("Listing", "লিস্টিং"), cell: (l) => <span className="flex items-center gap-3"><span className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg"><Cover hue={l.hue} photoId={l.id} src={l.cover} width={120} className="h-full w-full" /></span><span className="min-w-0"><span className="font-medium text-ink-900">{L(l.title)}</span><span className="block text-[11.5px] text-ink-400">{L(st.categories.find((c) => c.id === l.category)?.name ?? { en: l.category, bn: l.category })} · {tx("updated", "হালনাগাদ")} {rel(l.createdAt)}</span></span></span> },
            { key: "p", header: tx("From", "শুরু"), cell: (l) => bdt(Math.min(...l.packages.map((p) => p.price))), sort: (l) => Math.min(...l.packages.map((p) => p.price)) },
            { key: "o", header: tx("Orders", "অর্ডার"), cell: (l) => num(l.orders), sort: (l) => l.orders, hideOnMobile: true },
            { key: "s", header: tx("Status", "অবস্থা"), cell: (l) => <StatusBadge status={l.status} /> },
            { key: "a", header: "", cell: (l) => <span className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
              {!isServerId(l.id) && (l.status === "published" || (l.status === "suspended" && l.pausedBySeller)) && <Button size="sm" variant="ghost" aria-label={l.status === "published" ? tx("Pause", "বিরতি") : tx("Resume", "চালু")} onClick={() => { setListingPaused(l.id, l.status === "published"); toast.success(l.status === "published" ? tx("Listing paused", "লিস্টিং বিরতিতে") : tx("Listing live again", "লিস্টিং আবার সক্রিয়")); }}>{l.status === "published" ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Button>}
              <Link href={`/app/sell/listings/${l.id}/edit`}><Button size="sm" variant="ghost" aria-label={tx("Edit", "সম্পাদনা")}><Pencil className="h-4 w-4" /></Button></Link></span> },
          ]} />
      </div>
    </div>
  );
}

export default function SellerListings() {
  return <Suspense><Inner /></Suspense>;
}
