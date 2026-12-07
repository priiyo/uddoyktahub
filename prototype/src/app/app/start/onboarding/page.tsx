"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Save, X } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, RadioCards, Select, Textarea } from "@/components/ui/form";
import { Stepper } from "@/components/shared/timeline";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { DISTRICTS, DISTRICTS_BN } from "@/data/seed/people";
import type { EntProfile } from "@/data/types";

const SKILL_SUGGEST = ["Embroidery", "Cooking", "Graphic design", "Web development", "Photography", "Bookkeeping", "Tailoring", "Content writing", "Farming", "Teaching", "Sales", "Repair"];

/** E-01 guided onboarding questionnaire (FR-ENT-001) with draft save & resume (FR-ENT-005). */
export default function Onboarding() {
  const { tx, lang, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const router = useRouter();
  const existing = st.entProfiles.find((p) => p.id === user?.id);
  const [step, setStep] = useState(existing && !existing.completed ? existing.step : 0);
  const [p, setP] = useState<EntProfile>(
    existing ?? { id: user?.id ?? "", skills: [], experience: "", interests: [], availability: "part", stage: "idea", pathways: [], step: 0, completed: false, updatedAt: new Date().toISOString() },
  );
  const [district, setDistrict] = useState(user?.district ?? "Dhaka");
  const [skill, setSkill] = useState("");
  const [err, setErr] = useState("");
  const [interestsRaw, setInterestsRaw] = useState((existing?.interests ?? []).join(", "));
  const MIN_EXP = 5;
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => setErr(""), [step]);
  if (!user) return null;
  const steps = [tx("Skills", "দক্ষতা"), tx("Experience", "অভিজ্ঞতা"), tx("Location & time", "অবস্থান ও সময়"), tx("Business stage", "ব্যবসার পর্যায়")];

  function save(nextStep: number, completed = false, base: EntProfile = p) {
    const rec = { ...base, step: nextStep, completed, updatedAt: new Date().toISOString() };
    if (st.entProfiles.some((x) => x.id === rec.id)) st.patch("entProfiles", rec.id, rec);
    else st.add("entProfiles", rec);
    st.patch("users", user!.id, { district });
    setP(rec);
    setSaved(new Date().toISOString());
  }
  function next() {
    let cur = p;
    if (step === 0 && p.skills.length === 0) {
      const typed = skill.trim();
      if (!typed) { document.getElementById("skill")?.focus(); return setErr(tx("Add at least one skill: type it, or tap a suggestion below.", "অন্তত একটি দক্ষতা দিন: লিখুন, বা নিচের পরামর্শে চাপুন।")); }
      cur = { ...p, skills: [typed] };
      setSkill("");
    }
    if (step === 1 && p.experience.trim().length < MIN_EXP) { document.getElementById("exp")?.focus(); return setErr(tx(`Write a few words about your experience (at least ${MIN_EXP} characters).`, `অভিজ্ঞতা নিয়ে কয়েকটি শব্দ লিখুন (কমপক্ষে ${num(MIN_EXP)} অক্ষর)।`)); }
    setErr("");
    if (step < 3) {
      save(step + 1, false, cur);
      setStep(step + 1);
    } else {
      save(4, true);
      audit("onboarding.complete", "ent_profile", user!.id);
      toast.success(tx("Profile complete", "প্রোফাইল সম্পূর্ণ"), tx("Now choose your pathway.", "এবার আপনার পথ বেছে নিন।"));
      router.push("/app/start/pathways");
    }
  }
  const addSkill = (s: string) => {
    const v = s.trim();
    if (v && !p.skills.includes(v)) setP({ ...p, skills: [...p.skills, v] });
    setSkill("");
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader crumbs={[{ label: tx("Home", "হোম"), href: "/app/start" }, { label: tx("Onboarding", "অনবোর্ডিং") }]} title={tx("Tell us about you", "আপনার সম্পর্কে বলুন")} subtitle={tx("About 3 minutes. Your answers shape your learning path and action plan. You can save and come back.", "প্রায় ৩ মিনিট। আপনার উত্তরে শেখার পথ ও কর্মপরিকল্পনা তৈরি হবে। সংরক্ষণ করে পরে ফিরতে পারবেন।")} />
      <Card className="p-5 sm:p-7">
        <Stepper steps={steps} current={step} onStep={setStep} />
        <div className="mt-7 min-h-[260px]">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
              {step === 0 && (
                <div className="space-y-4">
                  <h2 className="text-[17px] font-semibold">{tx("What are you good at?", "আপনি কোন কাজে দক্ষ?")}</h2>
                  <form onSubmit={(e) => { e.preventDefault(); addSkill(skill); }} className="flex gap-2">
                    <Input id="skill" value={skill} aria-invalid={!!err} onChange={(e) => { setSkill(e.target.value); setErr(""); }} placeholder={tx("Type a skill and press Enter", "দক্ষতা লিখে এন্টার চাপুন")} aria-label={tx("Skill", "দক্ষতা")} />
                    <Button type="submit" variant="secondary">{tx("Add", "যোগ")}</Button>
                  </form>
                  <div className="flex min-h-9 flex-wrap gap-2">
                    <AnimatePresence>
                      {p.skills.map((s) => (
                        <motion.span key={s} layout initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="inline-flex items-center gap-1 rounded-full bg-brand-600 py-1 pr-1.5 pl-3 text-[13px] text-white">
                          {s}
                          <button onClick={() => setP({ ...p, skills: p.skills.filter((x) => x !== s) })} className="rounded-full p-0.5 hover:bg-white/20" aria-label={tx(`Remove ${s}`, `${s} সরান`)}>
                            <X className="h-3 w-3" />
                          </button>
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </div>
                  <div>
                    <p className="mb-2 text-[12.5px] text-ink-500">{tx("Suggestions", "পরামর্শ")}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {SKILL_SUGGEST.filter((s) => !p.skills.includes(s)).map((s) => (
                        <button key={s} onClick={() => addSkill(s)} className="rounded-full border border-line bg-surface px-3 py-1 text-[12.5px] text-ink-700 transition-colors hover:border-brand-300 hover:bg-brand-50">
                          + {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {step === 1 && (
                <div className="space-y-4">
                  <h2 className="text-[17px] font-semibold">{tx("Your experience and interests", "আপনার অভিজ্ঞতা ও আগ্রহ")}</h2>
                  <Field label={tx("Experience", "অভিজ্ঞতা")} htmlFor="exp" required error={err || false} hint={!err && tx(`${p.experience.trim().length} characters · a few words is enough`, `${num(p.experience.trim().length)} অক্ষর · কয়েকটি শব্দই যথেষ্ট`)}>
                    <Textarea id="exp" aria-invalid={!!err} value={p.experience} onChange={(e) => { setP({ ...p, experience: e.target.value }); setErr(""); }} placeholder={tx("e.g. 3 years cooking for neighbours, sold at a local fair", "যেমন: ৩ বছর প্রতিবেশীদের জন্য রান্না, স্থানীয় মেলায় বিক্রি")} />
                  </Field>
                  <Field label={tx("Interests (comma separated)", "আগ্রহ (কমা দিয়ে আলাদা)")} htmlFor="int">
                    <Input id="int" value={interestsRaw} placeholder={tx("e.g. food, online selling, design", "যেমন: খাবার, অনলাইন বিক্রি, ডিজাইন")} onChange={(e) => { setInterestsRaw(e.target.value); setP({ ...p, interests: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) }); }} />
                  </Field>
                </div>
              )}
              {step === 2 && (
                <div className="space-y-4">
                  <h2 className="text-[17px] font-semibold">{tx("Where and when can you work?", "কোথায় ও কখন কাজ করতে পারবেন?")}</h2>
                  <Field label={tx("District", "জেলা")} htmlFor="dist">
                    <Select id="dist" value={district} onChange={(e) => setDistrict(e.target.value)}>
                      {DISTRICTS.map((d) => <option key={d} value={d}>{lang === "bn" ? DISTRICTS_BN[d] : d}</option>)}
                    </Select>
                  </Field>
                  <RadioCards name="avail" value={p.availability} onChange={(v) => setP({ ...p, availability: v })} columns={3} options={[
                    { value: "part", label: tx("Part-time", "খণ্ডকালীন"), description: tx("A few hours a day", "দিনে কয়েক ঘণ্টা") },
                    { value: "full", label: tx("Full-time", "পূর্ণকালীন"), description: tx("This is my main work", "এটাই আমার মূল কাজ") },
                    { value: "weekends", label: tx("Weekends", "সপ্তাহান্তে"), description: tx("Fridays & Saturdays", "শুক্র ও শনিবার") },
                  ]} />
                </div>
              )}
              {step === 3 && (
                <div className="space-y-4">
                  <h2 className="text-[17px] font-semibold">{tx("Where is your business today?", "আপনার ব্যবসা এখন কোন পর্যায়ে?")}</h2>
                  <RadioCards name="stage" value={p.stage} onChange={(v) => setP({ ...p, stage: v })} options={[
                    { value: "idea", label: tx("Just an idea", "শুধু একটি ধারণা"), description: tx("No sales yet", "এখনো বিক্রি নেই") },
                    { value: "side", label: tx("Side income", "পার্শ্ব আয়"), description: tx("Occasional sales", "মাঝে মাঝে বিক্রি") },
                    { value: "running", label: tx("Running business", "চলমান ব্যবসা"), description: tx("Regular customers", "নিয়মিত গ্রাহক") },
                    { value: "growing", label: tx("Ready to grow", "বড় হতে প্রস্তুত"), description: tx("Hiring or expanding", "নিয়োগ বা সম্প্রসারণ") },
                  ]} />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
          {err && step !== 1 && <p className="mt-3 text-[13px] text-danger-600" role="alert">{err}</p>}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-5">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
            <ArrowLeft className="h-4 w-4" />
            {tx("Back", "পিছনে")}
          </Button>
          <Button variant="secondary" onClick={() => { save(step); toast.success(tx("Draft saved", "খসড়া সংরক্ষিত"), tx("Resume any time from Home.", "হোম থেকে যেকোনো সময় আবার শুরু করুন।")); }}>
            <Save className="h-4 w-4" />
            {tx("Save draft", "খসড়া সংরক্ষণ")}
          </Button>
          <AnimatePresence>{saved && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-1 text-[12px] text-success-600"><Check className="h-3.5 w-3.5" />{tx("Saved", "সংরক্ষিত")}</motion.span>}</AnimatePresence>
          <Button className="ml-auto" onClick={next}>
            {step === 3 ? tx("Finish", "শেষ করুন") : tx("Next", "পরবর্তী")}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </div>
  );
}
