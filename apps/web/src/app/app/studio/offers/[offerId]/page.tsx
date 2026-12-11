"use client";
import { useFlag } from "@/hooks/use-flag";
import { AiMark, quotaToast } from "@/components/shared/ai-mark";
import { useParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Check, Plus, Send, Trash2, X } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea, Select } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { canSeeOffer } from "@/lib/access";
import { useSession } from "@/hooks/use-session";
import { toast } from "@/components/ui/toast";
import { aiSuggest } from "@/services/studio";
import { audit } from "@/services/core";
import { latestReview, withdrawReview } from "@/services/ops";
import { CoverPicker } from "@/components/academy/lesson-media";
import { ApprovalTracker } from "@/components/shared/approval-tracker";
import Link from "next/link";
import { ArrowUpRight, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Offer, Pkg } from "@/data/types";

/** B-04 Offer & packages editor (FR-BIZ-004). Locked while under review. */
export default function OfferEditor() {
  const aiOn = useFlag("ai.assistant");
  const { offerId } = useParams<{ offerId: string }>();
  const { tx, L, bdt, num, lang } = useI18n();
  const router = useRouter();
  const st = useApp();
  const { user: sessUser, role: sessRole } = useSession();
  const o = st.offers.find((x) => x.id === offerId);
  const [busy, setBusy] = useState(false);
  if (!o) return <StudioShell>{() => <EmptyState title={tx("Offer not found", "অফার পাওয়া যায়নি")} />}</StudioShell>;
  if (!canSeeOffer(st, offerId, { userId: sessUser?.id, role: sessRole, orgId: null })) return <StudioShell>{() => <EmptyState kind="lock" title={tx("Offer not found", "অফার পাওয়া যায়নি")} body={tx("You can only open your own offers.", "শুধু নিজের অফার খুলতে পারবেন।")} />}</StudioShell>;
  const locked = o.status === "submitted" || o.status === "published" || o.status === "approved";
  const up = (p: Partial<Offer>) => st.patch("offers", o.id, { ...p, updatedAt: new Date().toISOString(), status: o.status });
  const setPkg = (i: number, p: Partial<Pkg>) => up({ packages: o.packages.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  return (
    <StudioShell>
      {() => (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2"><h1 className="text-[20px] font-semibold text-ink-900">{L(o.title)}</h1><StatusBadge status={o.status} />{o.aiAssisted && <span className="rounded bg-[#6b4ab0]/10 px-1.5 text-[11px] font-semibold text-[#6b4ab0]">AI-assisted</span>}</div>
            <div className="flex gap-2">{!locked && <Button variant="danger-ghost" onClick={() => { st.remove("offers", o.id); audit("offer.delete", "offer", o.id); router.push("/app/studio"); }}><Trash2 className="h-4 w-4" />{tx("Delete", "মুছুন")}</Button>}<Button onClick={() => router.push(`/app/studio/publish?offer=${o.id}`)} disabled={locked}><Send className="h-4 w-4" />{tx("Review & publish", "পর্যালোচনা ও প্রকাশ")}</Button></div>
          </div>
          {(() => {
            const rv = latestReview("offer", o.id);
            const reviewer = tx("Marketplace ops", "মার্কেটপ্লেস অপস");
            if (o.status === "submitted") return <ApprovalTracker state="waiting" reviewer={reviewer} submittedAt={rv?.createdAt} title={tx("Waiting for marketplace approval", "মার্কেটপ্লেস অনুমোদনের অপেক্ষায়")} body={tx("Editing is locked while ops reviews it. Withdraw it if you need to change something.", "অপস পর্যালোচনা করার সময় সম্পাদনা বন্ধ। কিছু বদলাতে চাইলে ফিরিয়ে নিন।")}
              actions={<Button size="sm" variant="secondary" onClick={() => { withdrawReview("offer", o.id); st.patch("offers", o.id, { status: "draft" }); toast.info(tx("Withdrawn. You can edit again.", "ফিরিয়ে নেওয়া হয়েছে। আবার সম্পাদনা করতে পারবেন।")); }}><Undo2 className="h-4 w-4" />{tx("Withdraw to edit", "ফিরিয়ে নিয়ে সম্পাদনা")}</Button>} />;
            if (o.status === "published" || o.status === "approved") return <ApprovalTracker state="approved" reviewer={reviewer} outcome={tx("Live", "চালু")} submittedAt={rv?.createdAt} decidedAt={rv?.decidedAt} decidedBy={rv?.decidedBy} note={rv?.note} title={tx("Approved and live on the marketplace", "অনুমোদিত ও মার্কেটপ্লেসে চালু")} body={tx("Buyers can now find and order it.", "ক্রেতারা এখন এটি খুঁজে অর্ডার করতে পারবেন।")}
              actions={<Link href={`/app/marketplace/${o.id}`}><Button size="sm" variant="lime"><ArrowUpRight className="h-4 w-4" />{tx("View live listing", "লাইভ লিস্টিং দেখুন")}</Button></Link>} />;
            if (o.status === "changes") return <ApprovalTracker state="changes" reviewer={reviewer} submittedAt={rv?.createdAt} decidedAt={rv?.decidedAt} decidedBy={rv?.decidedBy} note={rv?.note} title={tx("Ops asked for changes", "অপস পরিবর্তন চেয়েছে")} body={tx("Fix the points below, then submit again.", "নিচের বিষয়গুলো ঠিক করে আবার জমা দিন।")} />;
            return null;
          })()}
          <Card className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-[220px_1fr] sm:items-start">
            <div><p className="mb-2 text-[13px] font-semibold text-ink-900">{tx("Thumbnail", "থাম্বনেইল")}</p><CoverPicker hue={30} title={L(o.title)} value={o.cover} disabled={locked} onChange={(v) => up({ cover: v })} note={tx("Used on the listing when this offer is published.", "অফার প্রকাশ হলে লিস্টিংয়ে ব্যবহার হয়।")} /></div>
            <p className="text-[13px] leading-relaxed text-ink-500 sm:pt-7">{tx("A clear photo of your work helps buyers trust the offer. Use your own photo; no contact details on the image.", "কাজের স্পষ্ট ছবি ক্রেতার আস্থা বাড়ায়। নিজের ছবি দিন; ছবিতে যোগাযোগের তথ্য নয়।")}</p>
          </Card>
          <Card className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <Field label={tx("Offer title (English)", "অফারের শিরোনাম (ইংরেজি)")} required><Input disabled={locked} value={o.title.en} onChange={(e) => up({ title: { ...o.title, en: e.target.value } })} /></Field>
            <Field label={tx("Offer title (Bangla)", "অফারের শিরোনাম (বাংলা)")} required><Input lang="bn" disabled={locked} value={o.title.bn} onChange={(e) => up({ title: { ...o.title, bn: e.target.value } })} /></Field>
            <Field label={tx("Description", "বিবরণ")} className="sm:col-span-2" hint={aiOn && <button type="button" disabled={locked || busy} onClick={async () => { setBusy(true); const r = await aiSuggest(o.ownerId, "summary", o.title.en, lang); setBusy(false); if (!r) return quotaToast(); up({ summary: { ...o.summary, [lang]: r.out }, aiAssisted: true }); toast.info(tx("AI draft inserted (DEMO). Edit before publishing.", "এআই খসড়া যোগ (DEMO)। প্রকাশের আগে সম্পাদনা করুন।")); }} className="inline-flex items-center gap-1 font-medium text-[#6b4ab0] hover:underline disabled:opacity-50"><AiMark className="h-3 w-3" />{busy ? tx("Writing…", "লিখছে…") : tx("Draft with AI (DEMO)", "এআই দিয়ে খসড়া (DEMO)")}</button>}>
              <Textarea rows={3} disabled={locked} value={L(o.summary)} onChange={(e) => up({ summary: { ...o.summary, [lang]: e.target.value } })} />
            </Field>
            <Field label={tx("Category", "বিভাগ")}><Select disabled={locked} value={o.category} onChange={(e) => up({ category: e.target.value })}>{st.categories.filter((c) => c.active).map((c) => <option key={c.id} value={c.id}>{L(c.name)}</option>)}<option value={o.category}>{o.category}</option></Select></Field>
          </Card>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {o.packages.map((p, i) => (
              <motion.div key={p.tier} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                <Card className={cn("relative space-y-3 p-4", p.tier === "standard" && "ring-2 ring-brand-500")}>
                  {p.tier === "standard" && <span className="absolute -top-2.5 left-4 rounded-full bg-brand-600 px-2 py-0.5 text-[10.5px] font-semibold text-white">{tx("Most popular", "সবচেয়ে জনপ্রিয়")}</span>}
                  <p className="text-[11.5px] font-bold tracking-wider text-ink-400 uppercase">{p.tier}</p>
                  <Input aria-label={tx("Package name", "প্যাকেজের নাম")} disabled={locked} value={L(p.name)} onChange={(e) => setPkg(i, { name: { ...p.name, [lang]: e.target.value } })} />
                  <div className="grid grid-cols-3 gap-2">
                    <Field label={tx("Price", "দাম")}><Input disabled={locked} inputMode="numeric" value={p.price} onChange={(e) => setPkg(i, { price: Math.max(0, Math.round(Number(e.target.value)) || 0) })} /></Field>
                    <Field label={tx("Days", "দিন")}><Input disabled={locked} inputMode="numeric" value={p.days} onChange={(e) => setPkg(i, { days: Math.max(1, Math.round(Number(e.target.value)) || 1) })} /></Field>
                    <Field label={tx("Revisions", "সংশোধন")}><Input disabled={locked} inputMode="numeric" value={p.revisions} onChange={(e) => setPkg(i, { revisions: Math.max(0, Math.round(Number(e.target.value)) || 0) })} /></Field>
                  </div>
                  <p className="text-[22px] font-semibold tabular">{bdt(p.price)}</p>
                  <ul className="space-y-1.5">{p.features.map((f, k) => <li key={k} className="flex items-center gap-1.5 text-[13px]"><Check className="h-3.5 w-3.5 text-success-600" /><input aria-label={tx("Feature", "বৈশিষ্ট্য")} disabled={locked} className="min-w-0 flex-1 bg-transparent outline-none" value={L(f)} onChange={(e) => setPkg(i, { features: p.features.map((x, j) => (j === k ? { ...x, [lang]: e.target.value } : x)) })} />{!locked && <button aria-label={tx("Remove feature", "বৈশিষ্ট্য সরান")} onClick={() => setPkg(i, { features: p.features.filter((_, j) => j !== k) })}><X className="h-3.5 w-3.5 text-ink-300 hover:text-danger-600" /></button>}</li>)}</ul>
                  {!locked && <button onClick={() => setPkg(i, { features: [...p.features, { en: "New feature", bn: "নতুন বৈশিষ্ট্য" }] })} className="flex items-center gap-1 text-[12.5px] font-medium text-brand-700"><Plus className="h-3.5 w-3.5" />{tx("Add feature", "বৈশিষ্ট্য যোগ")}</button>}
                </Card>
              </motion.div>
            ))}
          </div>
          <p className="text-[12px] text-ink-500">{tx(`Buyers see these prices in BDT. The ${num(st.config.commissionPct)}% platform fee (configured, pending approval) is deducted from your settlement, not added to the buyer's price.`, `ক্রেতা টাকায় এই দাম দেখেন। ${num(st.config.commissionPct)}% প্ল্যাটফর্ম ফি (কনফিগারকৃত, অনুমোদন বাকি) আপনার সেটেলমেন্ট থেকে কাটা হয়, ক্রেতার দামে যোগ হয় না।`)}</p>
        </div>
      )}
    </StudioShell>
  );
}
