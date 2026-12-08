"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Award, BadgeCheck, Clock, Star, Trophy, XCircle, Zap } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader, KeyValue } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { canSeeRfq } from "@/lib/access";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { orderFromQuote, createRfq } from "@/services/market";
import { audit } from "@/services/core";
import { cn } from "@/lib/utils";

/** Q-04 RFQ detail & quotation comparison (FR-ORD-003/004; pending AP-15). */
export default function RfqDetail() {
  const { rfqId } = useParams<{ rfqId: string }>();
  const { tx, bdt, num, dec, date, rel } = useI18n();
  const { user, role, session } = useSession();
  const who = { userId: user?.id, role, orgId: session.orgId };
  const router = useRouter();
  const st = useApp();
  const [accept, setAccept] = useState<string | null>(null);
  const r = st.rfqs.find((x) => x.id === rfqId);
  if (!r) return <EmptyState title={tx("RFQ not found", "আরএফকিউ পাওয়া যায়নি")} />;
  if (!canSeeRfq(st, rfqId, who)) return <EmptyState kind="lock" title={tx("RFQ not found", "আরএফকিউ পাওয়া যায়নি")} body={tx("You can only open your organization's RFQs.", "শুধু আপনার প্রতিষ্ঠানের আরএফকিউ খুলতে পারবেন।")} />;
  const qs = st.quotes.filter((q) => q.rfqId === r.id && q.status !== "withdrawn");
  const low = Math.min(...qs.map((q) => q.amount));
  const fast = Math.min(...qs.map((q) => q.days));
  const owner = r.buyerId === user?.id;
  const sellerRating = (sid: string) => { const ls = st.listings.filter((l) => l.sellerId === sid); const n = ls.reduce((a, l) => a + l.reviews, 0); return n ? ls.reduce((a, l) => a + l.rating * l.reviews, 0) / n : 0; };
  async function doAccept() {
    const o = await orderFromQuote(r!, accept!);
    setAccept(null);
    toast.success(tx("Quote accepted. Order created.", "কোটেশন গৃহীত। অর্ডার তৈরি।"));
    router.push(`/app/checkout/${o.id}`);
  }
  return (
    <div>
      <PageHeader crumbs={[{ label: tx("RFQs", "আরএফকিউ"), href: "/app/buy/rfqs" }, { label: r.code }]} title={r.title} meta={<><StatusBadge status={r.status} /><span className="text-[12.5px] text-ink-500">{tx(`Quotes close ${date(r.deadline)}`, `কোটেশন বন্ধ ${date(r.deadline)}`)}</span></>}
        actions={owner && <>{r.status === "draft" && <Button onClick={() => { st.patch("rfqs", r.id, { status: "open" }); audit("rfq.publish", "rfq", r.code); toast.success(tx("Published", "প্রকাশিত")); }}>{tx("Publish", "প্রকাশ")}</Button>}{["open", "quoted", "draft"].includes(r.status) && <Button variant="ghost" onClick={() => { st.patch("rfqs", r.id, { status: "cancelled" }); audit("rfq.cancel", "rfq", r.code); toast.info(tx("RFQ cancelled", "আরএফকিউ বাতিল")); }}><XCircle className="h-4 w-4" />{tx("Cancel RFQ", "আরএফকিউ বাতিল")}</Button>}</>} />
      <SimNotice tone="info" className="mb-4">{tx("Working assumption pending AP-15 (RFQ in pilot?).", "AP-15 বাকি থাকা কার্যকর অনুমান (পাইলটে আরএফকিউ?)।")}</SimNotice>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <p className="mb-3 text-[15px] font-semibold text-ink-900">{tx(`Quotations (${qs.length})`, `কোটেশন (${num(qs.length)})`)}</p>
          {qs.length === 0 ? <Card><EmptyState kind="inbox" title={tx("No quotes yet", "এখনো কোটেশন নেই")} body={tx("Sellers have been notified. Tip: sign in as Rahima or Farhan to send one.", "বিক্রেতাদের জানানো হয়েছে। টিপ: কোট পাঠাতে রহিমা বা ফারহান হিসেবে সাইন ইন করুন।")} /></Card> : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence>
                {qs.sort((a, b) => a.amount - b.amount).map((q, i) => {
                  const s = st.users.find((u) => u.id === q.sellerId)!;
                  const rt = sellerRating(q.sellerId);
                  return (
                    <motion.div key={q.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                      <Card className={cn("relative flex h-full flex-col p-4", q.status === "accepted" && "ring-2 ring-success-600", q.status === "shortlisted" && "ring-2 ring-gold-400")}>
                        <div className="mb-2 flex flex-wrap gap-1">{q.amount === low && qs.length > 1 && <span className="flex items-center gap-0.5 rounded-full bg-success-50 px-2 py-0.5 text-[10.5px] font-semibold text-success-700"><Award className="h-3 w-3" />{tx("Lowest price", "সর্বনিম্ন দাম")}</span>}{q.days === fast && qs.length > 1 && <span className="flex items-center gap-0.5 rounded-full bg-info-50 px-2 py-0.5 text-[10.5px] font-semibold text-info-700"><Zap className="h-3 w-3" />{tx("Fastest", "দ্রুততম")}</span>}</div>
                        <div className="flex items-center gap-2"><Avatar src={s.photo} name={s.name} hue={s.avatarHue} size={32} /><div className="text-[13px]"><p className="flex items-center gap-1 font-semibold">{s.name}<BadgeCheck className="h-3.5 w-3.5 text-brand-600" /></p><p className="flex items-center gap-1 text-ink-500"><Star className="h-3 w-3 fill-gold-400 text-gold-400" />{rt ? dec(rt) : tx("New", "নতুন")} · {s.district}</p></div></div>
                        <p className="mt-3 text-[24px] font-semibold tabular">{bdt(q.amount)}</p>
                        <p className="flex items-center gap-1 text-[12.5px] text-ink-600"><Clock className="h-3.5 w-3.5" />{tx(`${q.days} days`, `${num(q.days)} দিন`)} · {tx("valid until", "মেয়াদ")} {date(q.validUntil)}</p>
                        <p className="mt-2 flex-1 text-[13px] text-ink-700">{q.note}</p>
                        <p className="mt-2 text-[11.5px] text-ink-400">{tx("Sent", "পাঠানো")} {rel(q.submittedAt)}</p>
                        <div className="mt-3 flex items-center gap-2"><StatusBadge status={q.status} />{owner && ["open", "quoted"].includes(r.status) && <div className="ml-auto flex gap-1.5">{q.status === "submitted" && <Button size="xs" variant="secondary" onClick={() => { st.patch("quotes", q.id, { status: "shortlisted" }); audit("quote.shortlist", "quote", q.id); }}>{tx("Shortlist", "শর্টলিস্ট")}</Button>}<Button size="xs" onClick={() => setAccept(q.id)}><Trophy className="h-3 w-3" />{tx("Accept", "গ্রহণ")}</Button></div>}</div>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
        <Card className="h-fit p-5"><p className="mb-2 font-semibold">{tx("Request", "অনুরোধ")}</p><p className="mb-4 text-[13.5px] text-ink-700">{r.description}</p><KeyValue cols={1} items={[{ k: tx("Budget", "বাজেট"), v: `${bdt(r.budgetMin)} – ${bdt(r.budgetMax)}` }, { k: tx("District", "জেলা"), v: r.district }, { k: tx("Visibility", "দৃশ্যমানতা"), v: r.visibility === "public" ? tx("All verified sellers", "সব যাচাইকৃত বিক্রেতা") : tx(`${r.invited.length} invited`, `${num(r.invited.length)} জন আমন্ত্রিত`) }, { k: tx("Attachments", "সংযুক্তি"), v: r.attachments.length ? r.attachments.join(", ") : "—" }]} />
          {owner && r.status === "cancelled" && <Button size="sm" variant="secondary" className="mt-4 w-full" onClick={async () => { const n = await createRfq({ ...r, title: r.title + " (copy)" }, false); router.push(`/app/buy/rfqs/${n.id}`); }}>{tx("Duplicate as draft", "খসড়া হিসেবে কপি")}</Button>}
        </Card>
      </div>
      <Dialog open={!!accept} onOpenChange={(v) => !v && setAccept(null)} title={tx("Accept this quote?", "এই কোটেশন গ্রহণ করবেন?")} description={tx("Other quotes will be declined and an order is created for payment.", "অন্য কোটেশনগুলো প্রত্যাখ্যাত হবে এবং পেমেন্টের জন্য অর্ডার তৈরি হবে।")} footer={<Button onClick={doAccept}>{tx("Accept & go to payment", "গ্রহণ ও পেমেন্টে যান")}</Button>} />
    </div>
  );
}
