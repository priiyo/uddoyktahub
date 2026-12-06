"use client";
import { motion } from "motion/react";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Avatar } from "@/components/ui/avatar";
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
        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <Card className="grid gap-4 p-5 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <Field key={f.k} label={L(f)} htmlFor={`p-${f.k}`} className={f.k === "pain" || f.k === "goal" ? "sm:col-span-2" : ""}>
                {f.k === "pain" || f.k === "goal" ? <Textarea id={`p-${f.k}`} rows={2} placeholder={L(f.ph)} value={w.persona[f.k] ?? ""} onChange={(e) => saveStudio(w.id, (x) => ({ persona: { ...x.persona, [f.k]: e.target.value } }))} /> : <Input id={`p-${f.k}`} placeholder={L(f.ph)} value={w.persona[f.k] ?? ""} onChange={(e) => saveStudio(w.id, (x) => ({ persona: { ...x.persona, [f.k]: e.target.value } }))} />}
              </Field>
            ))}
          </Card>
          <motion.div layout className="h-fit rounded-xl border border-line bg-gradient-to-b from-brand-50 to-surface p-6 text-center shadow-card lg:sticky lg:top-20">
            <Avatar name={w.persona.name || "?"} hue={150} size={72} className="mx-auto" />
            <p className="mt-3 text-[18px] font-semibold text-ink-900">{w.persona.name || tx("Your customer", "আপনার গ্রাহক")}</p>
            <p className="text-[13px] text-ink-500">{w.persona.job || "—"}</p>
            <div className="mt-4 space-y-2 text-left text-[13px]">
              <p><span className="font-semibold text-success-600">{tx("Wants:", "চান:")}</span> {w.persona.goal || "—"}</p>
              <p><span className="font-semibold text-danger-600">{tx("Frustrated by:", "বিরক্ত:")}</span> {w.persona.pain || "—"}</p>
              <p><span className="font-semibold text-ink-700">{tx("Finds you on:", "খুঁজে পান:")}</span> {w.persona.channel || "—"}</p>
              <p><span className="font-semibold text-ink-700">{tx("Budget:", "বাজেট:")}</span> {w.persona.budget || "—"}</p>
            </div>
          </motion.div>
        </div>
      )}
    </StudioShell>
  );
}
