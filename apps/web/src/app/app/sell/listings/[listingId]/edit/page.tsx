"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Plus, Save, Send, Trash2, X } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { ListingCard } from "@/components/shared/cards";
import { EmptyState } from "@/components/ui/empty";
import { SimNotice, StatusTag } from "@/components/ui/demo";
import { CoverPicker } from "@/components/academy/lesson-media";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { DISTRICTS, DISTRICTS_BN } from "@/data/seed/people";
import { saveListing, sellerVerification, submitListing } from "@/services/seller";
import { latestReview, withdrawReview } from "@/services/ops";
import { apiActive } from "@/services/api";
import { isServerId, serverError, serverSaveListing, syncMyListings, useServerSync } from "@/services/server-sync";
import { ApprovalTracker } from "@/components/shared/approval-tracker";
import { ArrowUpRight, PencilLine, Undo2 } from "lucide-react";
import type { Listing, Pkg } from "@/data/types";

const OFF_PLATFORM = /whatsapp|imo|bkash\s*number|01[3-9]\d{8}|@gmail|telegram/i;

/** M-03 Listing editor: bilingual copy, packages and pricing, preview, submit to moderation (FR-MKT-002/003). */
export default function ListingEditor() {
  const { listingId } = useParams<{ listingId: string }>();
  const { tx, L, lang } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const router = useRouter();
  const orig = st.listings.find((l) => l.id === listingId);
  const [d, setD] = useState<Listing | null>(orig ?? null);
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(false);
  const [tag, setTag] = useState("");
  const [editLive, setEditLive] = useState(false);
  useServerSync(syncMyListings, [user?.id]);
  if (!user) return null;
  if (!d || !orig || orig.sellerId !== user.id) return <EmptyState title={tx("Listing not found", "লিস্টিং পাওয়া যায়নি")} body={tx("It may belong to another seller.", "এটি অন্য বিক্রেতার হতে পারে।")} action={<Link href="/app/sell/listings"><Button size="sm">{tx("Back to listings", "লিস্টিংয়ে ফিরুন")}</Button></Link>} />;
  const set = (p: Partial<Listing>) => setD({ ...d, ...p });
  const setPkg = (i: number, p: Partial<Pkg>) => set({ packages: d.packages.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  const errs = {
    title: d.title.en.trim().length < 8 && tx("At least 8 characters in English", "ইংরেজিতে অন্তত ৮ অক্ষর"),
    summary: d.summary.en.trim().length < 20 && tx("Write at least 20 characters", "অন্তত ২০ অক্ষর লিখুন"),
    contact: OFF_PLATFORM.test(`${d.description.en} ${d.description.bn} ${d.summary.en}`) && tx("Remove phone numbers or off-platform contact details. Keep orders and payment on UddoyktaHub.", "ফোন নম্বর বা প্ল্যাটফর্মের বাইরের যোগাযোগ সরান। অর্ডার ও পেমেন্ট উদ্যোক্তাহাবেই রাখুন।"),
    price: d.packages.some((p, i) => p.price < 500 || (i > 0 && p.price <= d.packages[i - 1].price)) && tx("Prices must be at least ৳500 and rise from Basic to Premium", "দাম কমপক্ষে ৳৫০০ এবং বেসিক থেকে প্রিমিয়ামে বাড়তে হবে"),
  };
  const valid = !Object.values(errs).some(Boolean);
  const dirty = JSON.stringify(d) !== JSON.stringify(orig);
  // Server mode: drafts of a verified seller and every server listing are saved on the server (BR-003 is checked there).
  const onServer = apiActive() && (isServerId(d.id) || sellerVerification(user.id)?.status === "approved");
  const saveServer = async (send: boolean) => {
    setBusy(true);
    try {
      const id = await serverSaveListing(d, send);
      setBusy(false);
      return id;
    } catch (e) {
      setBusy(false);
      toast.error(serverError(e) ?? tx("The server did not save this listing", "সার্ভার লিস্টিংটি সংরক্ষণ করেনি"));
      return null;
    }
  };
  const save = async () => {
    if (onServer) {
      const id = await saveServer(false);
      if (!id) return;
      setD(useApp.getState().listings.find((l) => l.id === id) ?? d);
      if (id !== d.id) router.replace(`/app/sell/listings/${id}/edit`);
    } else saveListing(d.id, d);
    toast.success(tx("Draft saved", "খসড়া সংরক্ষিত"));
  };
  const submit = async () => {
    if (onServer) {
      if (!(await saveServer(true))) return;
    } else {
      setBusy(true); saveListing(d.id, d); await submitListing(d.id); setBusy(false);
    }
    toast.success(tx("Sent for review. Ops usually replies within 1 working day (DEMO).", "পর্যালোচনায় পাঠানো হয়েছে। অপস সাধারণত ১ কর্মদিবসে উত্তর দেয় (ডেমো)।"));
    router.push("/app/sell/listings");
  };
  const commission = st.config.commissionPct;
  const locked = orig.status === "pending" || orig.status === "suspended" || (orig.status === "published" && !editLive);
  const rv = latestReview("listing", orig.id);
  const reviewer = tx("Marketplace ops", "মার্কেটপ্লেস অপস");
  return (
    <div>
      <PageHeader crumbs={[{ label: tx("Listings", "লিস্টিং"), href: "/app/sell/listings" }, { label: L(d.title) }]} title={tx("Edit listing", "লিস্টিং সম্পাদনা")} meta={<StatusBadge status={orig.status} />}
        actions={orig.status === "pending" && !isServerId(orig.id) ? <Button variant="secondary" onClick={() => { withdrawReview("listing", orig.id); saveListing(orig.id, { status: "draft" }); toast.info(tx("Withdrawn. You can edit again.", "ফিরিয়ে নেওয়া হয়েছে। আবার সম্পাদনা করতে পারবেন।")); }}><Undo2 className="h-4 w-4" />{tx("Withdraw to edit", "ফিরিয়ে নিয়ে সম্পাদনা")}</Button>
          : orig.status === "pending" ? undefined
          : locked ? (orig.status === "published" ? <><Link href={`/app/marketplace/${orig.slug}`}><Button variant="secondary"><ArrowUpRight className="h-4 w-4" />{tx("View live", "লাইভ দেখুন")}</Button></Link><Button onClick={() => setEditLive(true)}><PencilLine className="h-4 w-4" />{tx("Edit listing", "লিস্টিং সম্পাদনা")}</Button></> : undefined)
          : <><Button variant="secondary" onClick={save} disabled={!dirty}><Save className="h-4 w-4" />{tx("Save draft", "খসড়া সংরক্ষণ")}</Button><Button onClick={submit} loading={busy} disabled={!valid}><Send className="h-4 w-4" />{tx("Submit for review", "পর্যালোচনায় পাঠান")}</Button></>} />
      {orig.status === "pending" && <ApprovalTracker className="mb-5" state="waiting" reviewer={reviewer} submittedAt={rv?.createdAt} title={tx("Waiting for marketplace approval", "মার্কেটপ্লেস অনুমোদনের অপেক্ষায়")} body={tx("Editing is locked while ops reviews it. Usually within 1 working day (DEMO).", "অপস পর্যালোচনার সময় সম্পাদনা বন্ধ। সাধারণত ১ কর্মদিবসে (ডেমো)।")} />}
      {orig.status === "published" && !editLive && <ApprovalTracker className="mb-5" state="approved" reviewer={reviewer} outcome={tx("Live", "চালু")} submittedAt={rv?.createdAt} decidedAt={rv?.decidedAt} decidedBy={rv?.decidedBy} title={tx("Approved and live", "অনুমোদিত ও চালু")} body={tx("Buyers can find and order this listing.", "ক্রেতারা এই লিস্টিং খুঁজে অর্ডার করতে পারবেন।")} />}
      {orig.status === "published" && editLive && <SimNotice tone="info" className="mb-4">{tx("Submitting changes sends this listing back to review and hides it until approved (working assumption).", "পরিবর্তন পাঠালে লিস্টিং আবার পর্যালোচনায় যাবে ও অনুমোদন পর্যন্ত লুকানো থাকবে (কার্যকর ধারণা)।")}</SimNotice>}
      {orig.status === "changes" && <ApprovalTracker className="mb-5" state="changes" reviewer={reviewer} submittedAt={rv?.createdAt} decidedAt={rv?.decidedAt} decidedBy={rv?.decidedBy} note={rv?.note} title={tx("Ops asked for changes", "অপস পরিবর্তন চেয়েছে")} body={tx("Update the listing, then submit again.", "লিস্টিং হালনাগাদ করে আবার জমা দিন।")} />}
      {orig.status === "suspended" && <ApprovalTracker className="mb-5" state="rejected" reviewer={reviewer} submittedAt={rv?.createdAt} decidedAt={rv?.decidedAt} decidedBy={rv?.decidedBy} note={rv?.note} title={tx("Listing is not live", "লিস্টিং চালু নেই")} body={tx("It was paused or removed. Resume it from your listings, or contact support.", "এটি থামানো বা সরানো হয়েছে। লিস্টিং পেজ থেকে আবার চালু করুন বা সাপোর্টে যোগাযোগ করুন।")} />}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        {user && sellerVerification(d.sellerId)?.status !== "approved" && <SimNotice tone="info" className="mb-4">{tx("Your seller verification is not approved yet. You can submit this listing for review, but it goes public only after verification (BR-003).", "আপনার বিক্রেতা যাচাই এখনো অনুমোদিত হয়নি। লিস্টিং পর্যালোচনায় পাঠাতে পারবেন, তবে যাচাইয়ের পরেই প্রকাশ হবে (BR-003)।")} <a className="font-medium underline" href="/app/sell/onboarding">{tx("Get verified", "যাচাই করুন")}</a></SimNotice>}
        <fieldset disabled={locked} className={`min-w-0 space-y-5 ${locked ? "opacity-80" : ""}`}>
          <Card className="p-5">
            <p className="mb-3 font-semibold text-ink-900">{tx("Thumbnail", "থাম্বনেইল")}</p>
            <div className="max-w-[420px]"><CoverPicker hue={d.hue} title={L(d.title)} value={d.cover} disabled={locked} onChange={(v) => set({ cover: v })} note={tx("Shown on your listing card and page.", "লিস্টিং কার্ড ও পেজে দেখায়।")} /></div>
          </Card>
          <Card className="space-y-4 p-5">
            <p className="font-semibold text-ink-900">{tx("Basics", "মৌলিক তথ্য")}</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={tx("Title (English)", "শিরোনাম (ইংরেজি)")} required error={errs.title}><Input value={d.title.en} maxLength={80} onChange={(e) => set({ title: { ...d.title, en: e.target.value } })} /></Field>
              <Field label={tx("Title (Bangla)", "শিরোনাম (বাংলা)")} optional={tx("recommended", "প্রস্তাবিত")}><Input value={d.title.bn} maxLength={80} onChange={(e) => set({ title: { ...d.title, bn: e.target.value } })} /></Field>
              <Field label={tx("Summary (English)", "সারাংশ (ইংরেজি)")} required error={errs.summary}><Textarea rows={2} value={d.summary.en} onChange={(e) => set({ summary: { ...d.summary, en: e.target.value } })} /></Field>
              <Field label={tx("Summary (Bangla)", "সারাংশ (বাংলা)")}><Textarea rows={2} value={d.summary.bn} onChange={(e) => set({ summary: { ...d.summary, bn: e.target.value } })} /></Field>
              <Field label={tx("Description (English)", "বিবরণ (ইংরেজি)")} className="sm:col-span-2" error={errs.contact}><Textarea rows={4} value={d.description.en} onChange={(e) => set({ description: { ...d.description, en: e.target.value } })} /></Field>
              <Field label={tx("Description (Bangla)", "বিবরণ (বাংলা)")} className="sm:col-span-2"><Textarea rows={3} value={d.description.bn} onChange={(e) => set({ description: { ...d.description, bn: e.target.value } })} /></Field>
            </div>
          </Card>
          <Card className="space-y-4 p-5">
            <p className="font-semibold text-ink-900">{tx("Category and delivery", "ক্যাটাগরি ও ডেলিভারি")}</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={tx("Category", "ক্যাটাগরি")}><Select value={d.category} onChange={(e) => set({ category: e.target.value })}>{st.categories.filter((c) => c.active).map((c) => <option key={c.id} value={c.id}>{L(c.name)}</option>)}</Select></Field>
              <Field label={tx("Listing type", "লিস্টিংয়ের ধরন")} hint={tx("Products and digital goods are deferred (status D).", "পণ্য ও ডিজিটাল পণ্য পরবর্তীতে (স্ট্যাটাস D)।")}><Select value={d.kind} onChange={(e) => set({ kind: e.target.value as Listing["kind"] })}><option value="service">{tx("Service", "সেবা")}</option><option value="product" disabled>{tx("Product (later release)", "পণ্য (পরবর্তী রিলিজ)")}</option><option value="digital" disabled>{tx("Digital (later release)", "ডিজিটাল (পরবর্তী রিলিজ)")}</option></Select></Field>
              <Field label={tx("District", "জেলা")}><Select value={d.district} onChange={(e) => set({ district: e.target.value })}>{DISTRICTS.map((x) => <option key={x} value={x}>{lang === "bn" ? DISTRICTS_BN[x] ?? x : x}</option>)}</Select></Field>
              <Field label={tx("Delivery", "ডেলিভারি")}><Select value={d.delivery} onChange={(e) => set({ delivery: e.target.value as Listing["delivery"] })}><option value="online">{tx("Online", "অনলাইন")}</option><option value="onsite">{tx("On-site", "সরেজমিনে")}</option><option value="both">{tx("Online or on-site", "অনলাইন বা সরেজমিনে")}</option></Select></Field>
              <Field label={tx("Usual response time (hours)", "সাধারণ উত্তরের সময় (ঘণ্টা)")}><Input type="number" min={1} max={72} value={d.responseHours} onChange={(e) => set({ responseHours: Number(e.target.value) || 1 })} /></Field>
              <Field label={tx("Tags", "ট্যাগ")}>
                <div className="flex gap-2"><Input value={tag} onChange={(e) => setTag(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && tag.trim()) { e.preventDefault(); set({ tags: Array.from(new Set([...d.tags, tag.trim()])).slice(0, 8) }); setTag(""); } }} placeholder={tx("Type and press Enter", "লিখে এন্টার চাপুন")} /></div>
                <div className="mt-2 flex flex-wrap gap-1.5">{d.tags.map((t) => <span key={t} className="inline-flex items-center gap-1 rounded-full bg-ink-100 px-2 py-0.5 text-[12px]">{t}<button aria-label={tx(`Remove ${t}`, `${t} সরান`)} onClick={() => set({ tags: d.tags.filter((x) => x !== t) })}><X className="h-3 w-3" /></button></span>)}</div>
              </Field>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-ink-900">{tx("Packages and pricing", "প্যাকেজ ও মূল্য")}</p><StatusTag status="A" /></div>
            <p className="mt-1 text-[12.5px] text-ink-500">{tx(`Prices in BDT. A ${commission}% platform fee applies to paid orders (from platform configuration).`, `দাম টাকায়। পরিশোধিত অর্ডারে ${commission}% প্ল্যাটফর্ম ফি প্রযোজ্য (প্ল্যাটফর্ম কনফিগারেশন থেকে)।`)}</p>
            {errs.price && <p role="alert" className="mt-2 text-[12.5px] text-danger-600">{errs.price}</p>}
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              {d.packages.map((p, i) => (
                <div key={p.tier} className="rounded-lg border border-line p-3">
                  <p className="text-[13px] font-semibold text-ink-900 capitalize">{L(p.name)}</p>
                  <div className="mt-2 space-y-2">
                    <Field label={tx("Price (৳)", "দাম (৳)")}><Input type="number" min={500} step={100} value={p.price} onChange={(e) => setPkg(i, { price: Number(e.target.value) || 0 })} /></Field>
                    <div className="grid grid-cols-2 gap-2">
                      <Field label={tx("Days", "দিন")}><Input type="number" min={1} value={p.days} onChange={(e) => setPkg(i, { days: Number(e.target.value) || 1 })} /></Field>
                      <Field label={tx("Revisions", "সংশোধন")}><Input type="number" min={0} value={p.revisions} onChange={(e) => setPkg(i, { revisions: Number(e.target.value) || 0 })} /></Field>
                    </div>
                    <p className="text-[12px] font-medium text-ink-700">{tx("Includes", "অন্তর্ভুক্ত")}</p>
                    {p.features.map((f, k) => <div key={k} className="flex gap-1"><Input value={L(f)} onChange={(e) => setPkg(i, { features: p.features.map((x, j) => (j === k ? (lang === "bn" ? { ...x, bn: e.target.value } : { ...x, en: e.target.value }) : x)) })} /><Button size="sm" variant="ghost" aria-label={tx("Remove", "সরান")} onClick={() => setPkg(i, { features: p.features.filter((_, j) => j !== k) })}><Trash2 className="h-4 w-4" /></Button></div>)}
                    <Button size="sm" variant="ghost" onClick={() => setPkg(i, { features: [...p.features, { en: "New item", bn: "নতুন আইটেম" }] })}><Plus className="h-4 w-4" />{tx("Add item", "আইটেম যোগ")}</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          {orig.status === "draft" && !isServerId(orig.id) && <div className="flex justify-end"><Button variant="ghost" className="text-danger-600" onClick={() => setDel(true)}><Trash2 className="h-4 w-4" />{tx("Delete draft", "খসড়া মুছুন")}</Button></div>}
        </fieldset>
        <div className="lg:sticky lg:top-20 lg:self-start">
          <p className="mb-2 text-[12.5px] font-medium text-ink-500">{tx("Preview in search", "সার্চে যেমন দেখাবে")}</p>
          <div className="pointer-events-none"><ListingCard l={d} /></div>
          <p className="mt-3 text-[12px] text-ink-500">{tx("Ops checks: clear title, honest pricing, no off-platform contact, category fit.", "অপস যা দেখে: স্পষ্ট শিরোনাম, সৎ মূল্য, প্ল্যাটফর্মের বাইরের যোগাযোগ নেই, সঠিক ক্যাটাগরি।")}</p>
        </div>
      </div>
      <Dialog open={del} onOpenChange={setDel} size="sm" title={tx("Delete this draft?", "এই খসড়া মুছবেন?")} description={tx("This cannot be undone in the demo.", "ডেমোতে এটি ফেরানো যাবে না।")}
        footer={<><Button variant="ghost" onClick={() => setDel(false)}>{tx("Keep", "রাখুন")}</Button><Button variant="danger" onClick={() => { st.remove("listings", d.id); toast.success(tx("Draft deleted", "খসড়া মুছে ফেলা হয়েছে")); router.push("/app/sell/listings"); }}>{tx("Delete", "মুছুন")}</Button></>} />
    </div>
  );
}
