"use client";
import { motion } from "motion/react";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Frown, Globe, Heart, MessageCircle, Wallet } from "lucide-react";
import { toChips } from "@/components/studio/visuals";
import { saveStudio } from "@/services/studio";

const FIELDS = [
  { k: "name", en: "Name & age", bn: "নাম ও বয়স", ph: { en: "Nadia, 31", bn: "নাদিয়া, ৩১" } },
  { k: "job", en: "Occupation & place", bn: "পেশা ও স্থান", ph: { en: "Bank officer in Dhaka", bn: "ঢাকার ব্যাংক কর্মকর্তা" } },
  { k: "goal", en: "What they want", bn: "তারা কী চান", ph: { en: "Gifts that feel personal", bn: "ব্যক্তিগত অনুভূতির উপহার" } },
  { k: "pain", en: "What frustrates them", bn: "কী তাদের বিরক্ত করে", ph: { en: "Mass-produced gifts look cheap", bn: "কারখানার উপহার সস্তা দেখায়" } },
  { k: "channel", en: "Where they find you", bn: "কোথায় আপনাকে পান", ph: { en: "Facebook, Instagram", bn: "ফেসবুক, ইনস্টাগ্রাম" } },
  { k: "budget", en: "Typical budget", bn: "সাধারণ বাজেট", ph: { en: "৳1,500–3,000 per gift", bn: "উপহারপ্রতি ৳১,৫০০–৩,০০০" } },
];

/** B-03 Customer persona (FR-BIZ-002). */
export default function PersonaPage() {
  const { tx, L } = useI18n();
  return (
    <StudioShell>
      {({ w }) => (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[400px_1fr]">
          <motion.div layout className="relative h-fit overflow-hidden rounded-[24px] bg-night-900 p-6 text-white lg:sticky lg:top-20">
            <div className="spot-dots pointer-events-none absolute inset-0 opacity-50" aria-hidden />
            <div className="relative">
              <div className="flex items-center gap-4">
                <span className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[conic-gradient(#c8f169,#3fd1a1,#c8f169)] p-[3px]"><span className="flex h-full w-full items-center justify-center rounded-full bg-night-800 text-[30px] font-semibold text-lime-300">{(w.persona.name || "?").trim().charAt(0).toUpperCase()}</span></span>
                <div className="min-w-0"><p className="text-[11.5px] font-semibold tracking-wide text-white/45 uppercase">{tx("Your customer", "আপনার গ্রাহক")}</p><p className="truncate text-[22px] font-semibold">{w.persona.name || "—"}</p><p className="truncate text-[13px] text-white/60">{w.persona.job || "—"}</p></div>
              </div>
              <div className="mt-6 space-y-3">
                <div className="relative rounded-2xl rounded-tl-md bg-white p-3.5 text-ink-900"><span className="mb-1 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-success-700 uppercase"><Heart className="h-3.5 w-3.5" />{tx("Wants", "চান")}</span><p className="text-[14px] leading-snug font-medium">{w.persona.goal || "—"}</p></div>
                <div className="relative ml-6 rounded-2xl rounded-tr-md bg-[#fdeeec] p-3.5 text-ink-900"><span className="mb-1 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-danger-600 uppercase"><Frown className="h-3.5 w-3.5" />{tx("Frustrated by", "বিরক্ত")}</span><p className="text-[14px] leading-snug font-medium">{w.persona.pain || "—"}</p></div>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/[0.06] p-3 ring-1 ring-white/10"><p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-white/50"><Globe className="h-3.5 w-3.5" />{tx("Finds you on", "খুঁজে পান")}</p><div className="flex flex-wrap gap-1">{toChips(w.persona.channel ?? "").map((c) => <span key={c} className="inline-flex items-center gap-1 rounded-full bg-lime-300/15 px-2 py-0.5 text-[11.5px] font-semibold text-lime-300"><MessageCircle className="h-3 w-3" />{c}</span>)}{!w.persona.channel && <span className="text-[12px] text-white/40">—</span>}</div></div>
                <div className="rounded-2xl bg-white/[0.06] p-3 ring-1 ring-white/10"><p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-white/50"><Wallet className="h-3.5 w-3.5" />{tx("Budget", "বাজেট")}</p><p className="text-[15px] leading-tight font-semibold text-white">{w.persona.budget || "—"}</p></div>
              </div>
            </div>
          </motion.div>
          <Card className="grid grid-cols-1 h-fit gap-4 rounded-[22px] p-5 sm:grid-cols-2">
            <p className="text-[13px] font-semibold text-ink-900 sm:col-span-2">{tx("Edit persona", "পারসোনা সম্পাদনা")}</p>
            {FIELDS.map((f) => (
              <Field key={f.k} label={L(f)} htmlFor={`p-${f.k}`} className={f.k === "pain" || f.k === "goal" ? "sm:col-span-2" : ""}>
                {f.k === "pain" || f.k === "goal" ? <Textarea id={`p-${f.k}`} rows={2} placeholder={L(f.ph)} value={w.persona[f.k] ?? ""} onChange={(e) => saveStudio(w.id, (x) => ({ persona: { ...x.persona, [f.k]: e.target.value } }))} /> : <Input id={`p-${f.k}`} placeholder={L(f.ph)} value={w.persona[f.k] ?? ""} onChange={(e) => saveStudio(w.id, (x) => ({ persona: { ...x.persona, [f.k]: e.target.value } }))} />}
              </Field>
            ))}
          </Card>
        </div>
      )}
    </StudioShell>
  );
}
