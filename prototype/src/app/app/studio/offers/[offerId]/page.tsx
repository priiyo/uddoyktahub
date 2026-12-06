"use client";
import { useParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Check, Plus, Send, Sparkles, Trash2, X } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea, Select } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { toast } from "@/components/ui/toast";
import { aiSuggest } from "@/services/studio";
import { audit } from "@/services/core";
import { cn } from "@/lib/utils";
import type { Offer, Pkg } from "@/data/types";

/** B-04 Offer & packages editor (FR-BIZ-004). Locked while under review. */
export default function OfferEditor() {
  const { offerId } = useParams<{ offerId: string }>();
  const { tx, L, bdt, num, lang } = useI18n();
  const router = useRouter();
  const st = useApp();
  const o = st.offers.find((x) => x.id === offerId);
  const [busy, setBusy] = useState(false);
  if (!o) return <StudioShell>{() => <EmptyState title={tx("Offer not found", "অফার পাওয়া যায়নি")} />}</StudioShell>;
  const locked = o.status === "submitted" || o.status === "published" || o.status === "approved";
  const up = (p: Partial<Offer>) => st.patch("offers", o.id, { ...p, updatedAt: new Date().toISOString(), status: o.status === "changes" ? "draft" : o.status });
  const setPkg = (i: number, p: Partial<Pkg>) => up({ packages: o.packages.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  return (
    <StudioShell>
      {() => (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2"><h1 className="text-[20px] font-semibold text-ink-900">{L(o.title)}</h1><StatusBadge status={o.status} />{o.aiAssisted && <span className="rounded bg-[#6b4ab0]/10 px-1.5 text-[11px] font-semibold text-[#6b4ab0]">AI-assisted</span>}</div>
            <div className="flex gap-2">{!locked && <Button variant="danger-ghost" onClick={() => { st.remove("offers", o.id); audit("offer.delete", "offer", o.id); router.push("/app/studio"); }}><Trash2 className="h-4 w-4" />{tx("Delete", "মুছুন")}</Button>}<Button onClick={() => router.push(`/app/studio/publish?offer=${o.id}`)} disabled={locked}><Send className="h-4 w-4" />{tx("Review & publish", "পর্যালোচনা ও প্রকাশ")}</Button></div>
          </div>
          {locked && <p className="rounded-md bg-info-50 px-3 py-2 text-[13px] text-info-700">{tx("This offer is under review or live, so editing is locked.", "অফারটি পর্যালোচনায় বা প্রকাশিত, তাই সম্পাদনা বন্ধ।")}</p>}
          <Card className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label={tx("Offer title (English)", "অফারের শিরোনাম (ইংরেজি)")} required><Input disabled={locked} value={o.title.en} onChange={(e) => up({ title: { ...o.title, en: e.target.value } })} /></Field>
            <Field label={tx("Offer title (Bangla)", "অফারের শিরোনাম (বাংলা)")} required><Input lang="bn" disabled={locked} value={o.title.bn} onChange={(e) => up({ title: { ...o.title, bn: e.target.value } })} /></Field>
            <Field label={tx("Description", "বিবরণ")} className="sm:col-span-2" hint={<button type="button" disabled={locked || busy} onClick={async () => { setBusy(true); const r = await aiSuggest(o.ownerId, "summary", o.title.en, lang); setBusy(false); up({ summary: { ...o.summary, [lang]: r.out }, aiAssisted: true }); toast.info(tx("AI draft inserted (DEMO). Edit before publishing.", "এআই খসড়া যোগ (DEMO)। প্রকাশের আগে সম্পাদনা করুন।")); }} className="inline-flex items-center gap-1 font-medium text-[#6b4ab0] hover:underline disabled:opacity-50"><Sparkles className="h-3 w-3" />{busy ? tx("Writing…", "লিখছে…") : tx("Draft with AI (DEMO)", "এআই দিয়ে খসড়া (DEMO)")}</button>}>
              <Textarea rows={3} disabled={locked} value={L(o.summary)} onChange={(e) => up({ summary: { ...o.summary, [lang]: e.target.value } })} />
            </Field>
            <Field label={tx("Category", "বিভাগ")}><Select disabled={locked} value={o.category} onChange={(e) => up({ category: e.target.value })}>{st.categories.filter((c) => c.active).map((c) => <option key={c.id} value={c.id}>{L(c.name)}</option>)}<option value={o.category}>{o.category}</option></Select></Field>
          </Card>
          <div className="grid gap-4 md:grid-cols-3">
            {o.packages.map((p, i) => (
              <motion.div key={p.tier} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                <Card className={cn("relative space-y-3 p-4", p.tier === "standard" && "ring-2 ring-brand-500")}>
                  {p.tier === "standard" && <span className="absolute -top-2.5 left-4 rounded-full bg-brand-600 px-2 py-0.5 text-[10.5px] font-semibold text-white">{tx("Most popular", "সবচেয়ে জনপ্রিয়")}</span>}
                  <p className="text-[11.5px] font-bold tracking-wider text-ink-400 uppercase">{p.tier}</p>
                  <Input aria-label={tx("Package name", "প্যাকেজের নাম")} disabled={locked} value={L(p.name)} onChange={(e) => setPkg(i, { name: { ...p.name, [lang]: e.target.value } })} />
                  <div className="grid grid-cols-3 gap-2">
                    <Field label={tx("Price", "দাম")}><Input disabled={locked} inputMode="numeric" value={p.price} onChange={(e) => setPkg(i, { price: Number(e.target.value) || 0 })} /></Field>
                    <Field label={tx("Days", "দিন")}><Input disabled={locked} inputMode="numeric" value={p.days} onChange={(e) => setPkg(i, { days: Number(e.target.value) || 1 })} /></Field>
                    <Field label={tx("Revisions", "সংশোধন")}><Input disabled={locked} inputMode="numeric" value={p.revisions} onChange={(e) => setPkg(i, { revisions: Number(e.target.value) || 0 })} /></Field>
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
