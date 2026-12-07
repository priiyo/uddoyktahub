"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { EntHero, HeroStats } from "@/components/ent/kit";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Tabs } from "@/components/ui/tabs";
import { SimNotice } from "@/components/ui/demo";

/** Q-02 Seller RFQ inbox (FR-ORD-002; pending AP-15). Shows open RFQs in the seller's categories or where invited. */
export default function SellerRfqInbox() {
  const { tx, bdt, date, rel } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const router = useRouter();
  const [tab, setTab] = useState<"new" | "quoted" | "closed">("new");
  if (!user) return null;
  const cats = new Set(st.listings.filter((l) => l.sellerId === user.id).map((l) => l.category));
  const visible = st.rfqs.filter((r) => r.buyerId !== user.id && r.status !== "draft" && (r.visibility === "invited" ? r.invited.includes(user.id) : cats.has(r.category)));
  const myQ = (id: string) => st.quotes.find((q) => q.rfqId === id && q.sellerId === user.id && q.status !== "withdrawn");
  const groups = { new: visible.filter((r) => ["open", "quoted"].includes(r.status) && !myQ(r.id)), quoted: visible.filter((r) => myQ(r.id)), closed: visible.filter((r) => !["open", "quoted"].includes(r.status) && !myQ(r.id)) };
  return (
    <div>
      <EntHero
        eyebrow={tx("RFQ inbox", "আরএফকিউ ইনবক্স")}
        title={groups.new.length ? tx(`${groups.new.length} buyer${groups.new.length === 1 ? "" : "s"} waiting for a quote`, `${groups.new.length}জন ক্রেতা কোটেশনের অপেক্ষায়`) : tx("No new requests right now", "এখন নতুন অনুরোধ নেই")}
        sub={tx("Buyers looking for what you offer. Quote with a price and delivery time.", "যে ক্রেতারা আপনার সেবা খুঁজছেন। দাম ও ডেলিভারি সময়সহ কোটেশন দিন।")}
        art={<HeroStats items={[{ l: tx("New", "নতুন"), v: groups.new.length, accent: true }, { l: tx("Quoted", "কোট দেওয়া"), v: groups.quoted.length }, { l: tx("Closed", "বন্ধ"), v: groups.closed.length }]} />}
      />
      <SimNotice tone="info" className="mb-4">{tx("Enquiries/RFQs are pending decision AP-15; shown as a working assumption.", "এনকোয়ারি/আরএফকিউ AP-15 সিদ্ধান্তের অপেক্ষায়; কার্যকর অনুমান হিসেবে দেখানো।")}</SimNotice>
      <Tabs id="srfq" value={tab} onChange={setTab} tabs={[{ value: "new", label: tx("New", "নতুন"), count: groups.new.length }, { value: "quoted", label: tx("My quotes", "আমার কোটেশন"), count: groups.quoted.length }, { value: "closed", label: tx("Closed", "বন্ধ"), count: groups.closed.length }]} />
      <div className="mt-4">
        <DataTable rows={groups[tab]} onRowClick={(r) => router.push(`/app/sell/rfqs/${r.id}/quote`)} search={(r) => `${r.code} ${r.title}`} empty={{ title: tx("Nothing here", "এখানে কিছু নেই") }}
          columns={[
            { key: "t", header: tx("Request", "অনুরোধ"), cell: (r) => <span><span className="font-medium text-ink-900">{r.title}</span><span className="block text-[11.5px] text-ink-400">{r.code} · {st.users.find((u) => u.id === r.buyerId)?.name} · {rel(r.createdAt)}</span></span> },
            { key: "b", header: tx("Budget", "বাজেট"), cell: (r) => `${bdt(r.budgetMin)}–${bdt(r.budgetMax)}` },
            { key: "v", header: tx("Type", "ধরন"), cell: (r) => (r.visibility === "invited" ? tx("Invited", "আমন্ত্রিত") : tx("Open", "খোলা")), hideOnMobile: true },
            { key: "d", header: tx("Closes", "বন্ধ"), cell: (r) => date(r.deadline), sort: (r) => r.deadline, hideOnMobile: true },
            { key: "s", header: tx("Status", "অবস্থা"), cell: (r) => <StatusBadge status={myQ(r.id)?.status ?? r.status} /> },
          ]} />
      </div>
    </div>
  );
}
