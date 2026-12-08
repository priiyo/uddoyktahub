"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Clock, Mail, MapPin } from "lucide-react";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { submitLead } from "@/services/marketing";
import type { Lead } from "@/data/types";

const TOPICS: Lead["topic"][] = ["institution", "corporate", "seller", "press", "other"];

function Inner() {
  const { tx } = useI18n();
  const sp = useSearchParams();
  const initial = (TOPICS as string[]).includes(sp.get("topic") ?? "") ? (sp.get("topic") as Lead["topic"]) : "other";
  const [f, setF] = useState({ name: "", org: "", email: "", phone: "", topic: initial, message: "", consent: false });
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const errs = {
    name: f.name.trim().length < 2 && tx("Please enter your name", "আপনার নাম লিখুন"),
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email) && tx("Enter a valid email", "সঠিক ইমেইল দিন"),
    message: f.message.trim().length < 10 && tx("Tell us a little more (10+ characters)", "আরেকটু লিখুন (১০+ অক্ষর)"),
  };
  const ok = !errs.name && !errs.email && !errs.message;
  const topicLabel: Record<Lead["topic"], string> = { institution: tx("Sponsor a cohort (institution)", "ব্যাচ স্পনসর (প্রতিষ্ঠান)"), corporate: tx("Corporate buying", "কর্পোরেট ক্রয়"), seller: tx("Selling on UddoyktaHub", "উদ্যোক্তাহাবে বিক্রি"), press: tx("Press & partnerships", "প্রেস ও অংশীদারিত্ব"), other: tx("Something else", "অন্য কিছু") };
  return (
    <div className="mx-auto grid grid-cols-1 max-w-5xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1fr_1.3fr]">
      <div>
        <h1 className="text-[30px] font-semibold tracking-[-0.03em] text-ink-900">{tx("Talk to us", "আমাদের সাথে কথা বলুন")}</h1>
        <p className="mt-2 text-[15px] text-ink-600">{tx("Institutions, corporate buyers, sellers and partners. We reply within two working days.", "প্রতিষ্ঠান, কর্পোরেট ক্রেতা, বিক্রেতা ও অংশীদার। আমরা দুই কর্মদিবসের মধ্যে উত্তর দিই।")}</p>
        <ul className="mt-6 space-y-3 text-[14px] text-ink-700">
          <li className="flex gap-3"><MapPin className="h-5 w-5 text-brand-600" />{tx("Dhaka, Bangladesh (sample address)", "ঢাকা, বাংলাদেশ (নমুনা ঠিকানা)")}</li>
          <li className="flex gap-3"><Mail className="h-5 w-5 text-brand-600" />hello@uddoyktahub.example</li>
          <li className="flex gap-3"><Clock className="h-5 w-5 text-brand-600" />{tx("Sun–Thu, 9:00–18:00 (Asia/Dhaka)", "রবি–বৃহস্পতি, ৯:০০–১৮:০০ (এশিয়া/ঢাকা)")}</li>
        </ul>
        <p className="mt-6 text-[13px] text-ink-500">{tx("Already a member? ", "আগে থেকেই সদস্য? ")}<Link href="/app/support" className="font-medium text-brand-700 hover:underline">{tx("Open a support ticket", "সাপোর্ট টিকিট খুলুন")}</Link></p>
      </div>
      <div className="rounded-xl border border-line bg-surface p-6 shadow-card">
        <AnimatePresence mode="wait">
          {done ? (
            <motion.div key="ok" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="py-8 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-success-600" />
              <p className="mt-3 text-[18px] font-semibold text-ink-900">{tx("Message received", "বার্তা পেয়েছি")}</p>
              <p className="mt-1 text-[14px] text-ink-600">{tx(`Your reference is ${done}. A confirmation email was written to the demo outbox (not sent).`, `আপনার রেফারেন্স ${done}। নিশ্চিতকরণ ইমেইল ডেমো আউটবক্সে লেখা হয়েছে (পাঠানো হয়নি)।`)}</p>
              <Button variant="secondary" className="mt-5" onClick={() => { setDone(null); setTouched(false); setF({ ...f, message: "" }); }}>{tx("Send another", "আরেকটি পাঠান")}</Button>
            </motion.div>
          ) : (
            <motion.form key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} noValidate className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setTouched(true); if (!ok) return; setBusy(true); const code = await submitLead({ name: f.name.trim(), org: f.org.trim() || undefined, email: f.email.trim(), phone: f.phone.trim() || undefined, topic: f.topic, message: f.message.trim(), source: initial === "institution" ? "institutions" : "contact", consent: f.consent }); setBusy(false); setDone(code); }}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label={tx("Your name", "আপনার নাম")} required error={touched && errs.name}><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></Field>
                <Field label={tx("Organisation", "প্রতিষ্ঠান")} optional={tx("optional", "ঐচ্ছিক")}><Input value={f.org} onChange={(e) => setF({ ...f, org: e.target.value })} autoComplete="organization" /></Field>
                <Field label={tx("Email", "ইমেইল")} required error={touched && errs.email}><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></Field>
                <Field label={tx("Phone", "ফোন")} optional={tx("optional", "ঐচ্ছিক")}><Input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" placeholder="01XXXXXXXXX" /></Field>
              </div>
              <Field label={tx("What is it about?", "বিষয় কী?")}><Select value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value as Lead["topic"] })}>{TOPICS.map((t) => <option key={t} value={t}>{topicLabel[t]}</option>)}</Select></Field>
              <Field label={tx("Message", "বার্তা")} required error={touched && errs.message}><Textarea rows={5} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
              <Checkbox checked={f.consent} onChange={(v) => setF({ ...f, consent: v })} label={tx("You may send me occasional updates (optional)", "মাঝে মাঝে আপডেট পাঠাতে পারেন (ঐচ্ছিক)")} description={tx("We only use your details to answer this message unless you tick this.", "এটিতে টিক না দিলে আপনার তথ্য শুধু এই বার্তার উত্তরে ব্যবহার হবে।")} />
              <SimNotice>{tx("DEMO: your message is stored in this browser only.", "ডেমো: আপনার বার্তা শুধু এই ব্রাউজারে রাখা হয়।")}</SimNotice>
              <Button type="submit" className="w-full" loading={busy}>{tx("Send message", "বার্তা পাঠান")}</Button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** P-14 Contact / enquiry (SRS §2.3 Visitor enquiry). Enquiries feed the marketing lead list (D17, status C). */
export default function Contact() {
  return <Suspense><Inner /></Suspense>;
}
