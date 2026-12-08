"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Lightbulb, Rocket, Sprout, TrendingUp, Wand2 } from "lucide-react";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, RadioCards, Select } from "@/components/ui/form";
import { Stepper } from "@/components/shared/timeline";
import { toast } from "@/components/ui/toast";
import { createWorkspace } from "@/services/studio";
import { DISTRICTS } from "@/data/seed/people";

/** B-01 Studio setup wizard (FR-BIZ-001). */
export function SetupWizard() {
  const { tx } = useI18n();
  const { user, org } = useSession();
  const [step, setStep] = useState(0);
  const [d, setD] = useState({ name: "", sector: "craft", district: user?.district ?? "Dhaka", structure: "sole", team: "1", stage: "idea" });
  const [err, setErr] = useState<string | false>(false);
  const steps = [tx("Business", "ব্যবসা"), tx("Stage", "পর্যায়"), tx("Structure", "কাঠামো")];
  function next() {
    if (step === 0 && d.name.trim().length < 2) return setErr(tx("Give your business a name (you can change it later).", "ব্যবসার একটি নাম দিন (পরে বদলানো যাবে)।"));
    setErr(false);
    if (step < 2) return setStep(step + 1);
    createWorkspace(user!.id, org?.id ?? "o_platform", d);
    toast.success(tx("Your studio is ready", "আপনার স্টুডিও প্রস্তুত"), tx("Start with the canvas.", "ক্যানভাস দিয়ে শুরু করুন।"));
  }
  return (
    <div className="mx-auto max-w-2xl py-6">
      <div className="mb-6 text-center"><motion.span initial={{ rotate: -12, scale: 0.8 }} animate={{ rotate: 0, scale: 1 }} className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-raised"><Wand2 className="h-6 w-6" /></motion.span><h1 className="mt-4 text-[24px] font-semibold tracking-[-0.02em] text-ink-900">{tx("Set up your Business Studio", "আপনার বিজনেস স্টুডিও তৈরি করুন")}</h1><p className="mt-1 text-ink-500">{tx("Three quick questions. Everything saves as you go.", "তিনটি দ্রুত প্রশ্ন। সবকিছু চলার পথে সংরক্ষিত হয়।")}</p></div>
      <Stepper steps={steps} current={step} />
      <Card className="mt-5 overflow-hidden p-6">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }} className="space-y-4">
            {step === 0 && <>
              <Field label={tx("Business name", "ব্যবসার নাম")} required error={err} htmlFor="bn"><Input id="bn" autoFocus value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder={tx("e.g. Paba Handloom House", "যেমন পাবা তাঁত ঘর")} /></Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label={tx("Sector", "খাত")}><Select value={d.sector} onChange={(e) => setD({ ...d, sector: e.target.value })}>{[["craft", tx("Craft & handloom", "হস্তশিল্প ও তাঁত")], ["food", tx("Food & agro", "খাদ্য ও কৃষি")], ["digital", tx("Digital services", "ডিজিটাল সেবা")], ["beauty", tx("Beauty & fashion", "সৌন্দর্য ও ফ্যাশন")], ["repair", tx("Repair & technical", "মেরামত ও কারিগরি")], ["education", tx("Education & training", "শিক্ষা ও প্রশিক্ষণ")]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
                <Field label={tx("District", "জেলা")}><Select value={d.district} onChange={(e) => setD({ ...d, district: e.target.value })}>{DISTRICTS.map((x) => <option key={x}>{x}</option>)}</Select></Field>
              </div>
            </>}
            {step === 1 && <RadioCards name="stage" value={d.stage} onChange={(v) => setD({ ...d, stage: v })} options={[{ value: "idea", label: tx("Just an idea", "শুধু ধারণা"), description: tx("Not selling yet", "এখনো বিক্রি নেই"), icon: <Lightbulb className="h-4 w-4" /> }, { value: "validation", label: tx("Testing", "পরীক্ষা"), description: tx("A few customers", "কয়েকজন গ্রাহক"), icon: <Sprout className="h-4 w-4" /> }, { value: "launch", label: tx("Launching", "চালু হচ্ছে"), description: tx("Ready to sell regularly", "নিয়মিত বিক্রির জন্য প্রস্তুত"), icon: <Rocket className="h-4 w-4" /> }, { value: "growth", label: tx("Growing", "বাড়ছে"), description: tx("Steady sales, want more", "নিয়মিত বিক্রি, আরও চাই"), icon: <TrendingUp className="h-4 w-4" /> }]} />}
            {step === 2 && <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={tx("Legal structure", "আইনি কাঠামো")}><Select value={d.structure} onChange={(e) => setD({ ...d, structure: e.target.value })}><option value="sole">{tx("Sole proprietor", "একক মালিকানা")}</option><option value="partnership">{tx("Partnership", "অংশীদারি")}</option><option value="ltd">{tx("Private limited", "প্রাইভেট লিমিটেড")}</option><option value="none">{tx("Not registered yet", "এখনো নিবন্ধিত নয়")}</option></Select></Field>
              <Field label={tx("Team size", "টিমের আকার")}><Input inputMode="numeric" value={d.team} onChange={(e) => setD({ ...d, team: e.target.value })} /></Field>
            </div>}
          </motion.div>
        </AnimatePresence>
        <div className="mt-6 flex justify-between"><Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft className="h-4 w-4" />{tx("Back", "পেছনে")}</Button><Button onClick={next}>{step < 2 ? tx("Continue", "এগিয়ে যান") : tx("Create studio", "স্টুডিও তৈরি")}<ArrowRight className="h-4 w-4" /></Button></div>
      </Card>
    </div>
  );
}
