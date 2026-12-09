"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check } from "lucide-react";
import { z } from "zod";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { OtpInput } from "@/components/shared/otp-input";
import { toast } from "@/components/ui/toast";
import { adoptApiUser, checkOtp, completeLogin, otpError, registerAccount, sendOtp } from "@/services/auth";
import { API_ENABLED, apiCreateOrg, apiMe, apiSendOtp, apiVerifyOtp, rememberApiSession, type ApiError } from "@/services/api";
import { PasswordInput } from "@/components/shared/password-input";
import { DISTRICTS, DISTRICTS_BN } from "@/data/seed/people";
import { BD_PHONE, cn } from "@/lib/utils";
import { DEMO_OTP } from "@/data/seed/people";

import { IntentCards } from "@/components/auth/intent-cards";
import { ACCENT, EMPTY_DETAILS, INTENT_HEAD, IntentForm, IntentPreview, detailsValid, useAuthPanel, type Intent, type IntentDetails } from "@/components/auth/intent";

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

export default function RegisterPage() {
  const { tx, lang } = useI18n();
  const router = useRouter();
  const setLang = useApp((s) => s.setLang);
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [d, setD] = useState<IntentDetails>(EMPTY_DETAILS);
  const [dTouched, setDTouched] = useState(false);
  const { setPanel } = useAuthPanel();
  const [intent, setIntent] = useState<Intent>("learn");
  const [f, setF] = useState({ name: "", identifier: "", password: "", district: "Dhaka", terms: false, privacy: false, seller: false });
  const [touched, setTouched] = useState(false);
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [demoCode, setDemoCode] = useState("");
  // Real server sign-up (mobile OTP) for the self-service roles. Institutions are set up by platform staff, so that
  // path stays the in-browser DEMO (FR-ORG-001/002).
  const viaApi = API_ENABLED && intent !== "institution";

  useEffect(() => { setPanel(step >= 1 ? { intent, d, name: f.name.trim() } : null); }, [step, intent, d, f.name, setPanel]);
  useEffect(() => () => setPanel(null), [setPanel]);
  const dOk = detailsValid(intent, d);

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(2, tx("Enter your full name", "পুরো নাম লিখুন")),
        identifier: viaApi
          ? z.string().trim().refine((v) => BD_PHONE.test(v.replace(/[\s-]/g, "")), tx("Enter a Bangladeshi mobile number (01XXXXXXXXX)", "বাংলাদেশি মোবাইল নম্বর (০১XXXXXXXXX) দিন"))
          : z.string().trim().refine((v) => BD_PHONE.test(v.replace(/[\s-]/g, "")) || z.email().safeParse(v).success, tx("Enter a valid email or Bangladeshi mobile (01XXXXXXXXX)", "সঠিক ইমেইল বা বাংলাদেশি মোবাইল (০১XXXXXXXXX) দিন")),
        password: viaApi ? z.string() : z.string().refine((v) => strength(v) >= 3, tx("Use 8+ characters with upper and lower case and a number", "বড় ও ছোট হাতের অক্ষর এবং সংখ্যাসহ ৮+ অক্ষর ব্যবহার করুন")),
        terms: z.literal(true, tx("You must accept the Terms", "শর্তাবলি গ্রহণ করতে হবে")),
        privacy: z.literal(true, tx("You must accept the Privacy Notice", "গোপনীয়তা নীতি গ্রহণ করতে হবে")),
      }),
    [tx, viaApi],
  );
  const parsed = schema.safeParse(f);
  const errors: Record<string, string> = {};
  if (!parsed.success) for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
  if (intent === "sell" && !f.seller) errors.seller = tx("Sellers must accept the seller terms", "বিক্রেতাদের বিক্রেতা শর্তাবলি গ্রহণ করতে হবে");
  const err = (k: string) => (touched ? errors[k] : undefined);
  const pwS = strength(f.password);

  async function next(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (Object.keys(errors).length) return;
    setBusy(true);
    if (viaApi) {
      const ok = await sendApiCode();
      setBusy(false);
      if (ok) setStep(3);
      return;
    }
    const r = await sendOtp(f.identifier, "register");
    setBusy(false);
    setSentTo(r.to);
    setStep(3);
  }
  async function sendApiCode() {
    try {
      const r = await apiSendOtp(f.identifier.trim());
      setDemoCode(r.demoCode ?? "");
      setSentTo(f.identifier.trim());
      return true;
    } catch (e) {
      const er = e as ApiError;
      toast.error(er.status === 429 ? tx("Too many codes. Wait a minute and try again.", "অনেকবার কোড চাওয়া হয়েছে। এক মিনিট পরে আবার চেষ্টা করুন।") : (er.detail ?? tx("Could not send the code", "কোড পাঠানো যায়নি")));
      return false;
    }
  }
  /** Server sign-up: the code creates the account with the chosen role, then a seller business / company profile. */
  async function verifyApi() {
    // "Buy for my business" + "Small business (SME)" signs up an SME client (SRS role SME); corporate stays a buyer.
    const smeClient = intent === "buy" && d.buyerType === "sme";
    const role = intent === "sell" ? "SEL" : smeClient ? "SME" : intent === "buy" ? "BUY" : "ENT";
    try {
      const r = await apiVerifyOtp({ phoneNumber: f.identifier.trim(), code, acceptTerms: true, acceptPrivacy: true, displayName: f.name.trim(), preferredLocale: lang, intent: role });
      if (r.isNewUser && intent === "sell") await apiCreateOrg({ type: "seller_business", legalName: d.shop.trim() || f.name.trim(), district: f.district });
      if (r.isNewUser && intent === "buy" && d.company.trim()) await apiCreateOrg({ type: smeClient ? "sme" : "corporate_buyer", legalName: d.company.trim(), district: f.district });
      const me = r.isNewUser && (intent === "sell" || intent === "buy") ? await apiMe() : r.me;
      rememberApiSession(me);
      const u = adoptApiUser(me);
      if (r.isNewUser) useApp.getState().patch("users", u.id, { district: f.district });
      completeLogin(u.id, false);
      setLang(lang);
      setBusy(false);
      if (!r.isNewUser) {
        toast.info(tx("This number already has an account", "এই নম্বরে আগেই অ্যাকাউন্ট আছে"), tx("You are signed in to it.", "সেটিতেই সাইন ইন করা হলো।"), true);
        router.replace("/app");
        return;
      }
      toast.success(tx("Account created", "অ্যাকাউন্ট তৈরি হয়েছে"), intent === "sell" ? tx("Next: get your seller business verified.", "এরপর: বিক্রেতা ব্যবসা যাচাই করান।") : tx("Let's set up your profile.", "চলুন প্রোফাইল সাজাই।"), true);
      router.replace(intent === "sell" ? "/app/sell/onboarding" : smeClient ? "/app/sme" : intent === "buy" ? "/app/buy" : "/app/start/onboarding");
    } catch (e) {
      setBusy(false);
      const er = e as ApiError;
      setCodeErr(er.status === 400 ? tx("That code is wrong or has expired. Send a new code.", "কোডটি ভুল বা মেয়াদোত্তীর্ণ। নতুন কোড পাঠান।") : (er.detail ?? tx("Could not create the account", "অ্যাকাউন্ট তৈরি করা যায়নি")));
    }
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (viaApi) return verifyApi();
    const res = await checkOtp(code, "register");
    if (res !== "ok") {
      setBusy(false);
      setCodeErr(otpError(res, tx));
      return;
    }
    const r = await registerAccount({ name: f.name.trim(), identifier: f.identifier.trim(), password: f.password, intent, district: f.district, lang, details: d });
    setBusy(false);
    if (!r.ok) {
      setStep(2);
      toast.error(tx("An account already uses this email or phone", "এই ইমেইল বা ফোনে আগেই অ্যাকাউন্ট আছে"), tx("Sign in instead, or reset your password.", "সাইন ইন করুন বা পাসওয়ার্ড রিসেট করুন।"));
      return;
    }
    completeLogin(r.user.id, intent === "institution");
    setLang(lang);
    toast.success(tx("Account created", "অ্যাকাউন্ট তৈরি হয়েছে"), tx("Let's set up your profile.", "চলুন প্রোফাইল সাজাই।"), true);
    router.push(intent === "learn" ? "/app/start/onboarding" : intent === "sell" ? "/app/sell/onboarding" : intent === "buy" ? (d.buyerType === "sme" ? "/app/sme" : "/app/buy") : "/app/institution");
  }

  const intents = [
    { value: "learn" as const, label: tx("Learn & start a business", "শিখুন ও ব্যবসা শুরু করুন"), description: tx("Courses, Business Studio, mentors", "কোর্স, বিজনেস স্টুডিও, মেন্টর") },
    { value: "sell" as const, label: tx("Sell services or products", "সেবা বা পণ্য বিক্রি"), description: tx("List offers, answer RFQs", "অফার তালিকাভুক্ত করুন, আরএফকিউর উত্তর দিন") },
    { value: "buy" as const, label: tx("Buy for my business", "ব্যবসার জন্য কিনুন"), description: tx("Find providers, post RFQs", "সেবাদাতা খুঁজুন, আরএফকিউ দিন") },
    { value: "institution" as const, label: tx("Run programmes", "কর্মসূচি পরিচালনা"), description: tx("Institutions, NGOs, sponsors", "প্রতিষ্ঠান, এনজিও, স্পনসর") },
  ];

  return (
    <div>
      <div className="mb-6 flex items-center gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-ink-100">
            <motion.div className="h-full bg-brand-500" initial={false} animate={{ width: step >= i ? "100%" : "0%" }} style={{ background: step >= 1 ? ACCENT[intent] : undefined }} transition={{ duration: 0.4 }} />
          </div>
        ))}
      </div>
      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.div key="s0" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }}>
            <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{tx("What brings you to UddoyktaHub?", "উদ্যোক্তাহাবে কেন এসেছেন?")}</h1>
            <p className="mt-1 text-[14px] text-ink-500">{tx("You can add more roles later. One account can hold several.", "পরে আরও ভূমিকা যোগ করা যাবে। একটি অ্যাকাউন্টে একাধিক ভূমিকা থাকতে পারে।")}</p>
            <div className="mt-6">
              <IntentCards value={intent} onChange={setIntent} options={intents} />
            </div>
            <Button size="lg" className="mt-6 w-full" onClick={() => setStep(1)}>
              {tx("Continue", "এগিয়ে যান")}
            </Button>
            <p className="mt-4 text-center text-[13.5px] text-ink-500">
              {tx("Already have an account? ", "অ্যাকাউন্ট আছে? ")}
              <Link href="/login" className="font-medium text-brand-600 hover:underline">
                {tx("Sign in", "সাইন ইন")}
              </Link>
            </p>
          </motion.div>
        )}
        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }}>
            <button onClick={() => setStep(0)} className="mb-4 flex w-fit items-center gap-1 text-[13px] font-medium text-ink-500 hover:text-ink-900">
              <ArrowLeft className="h-4 w-4" />
              {tx("Back", "পিছনে")}
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-white" style={{ background: ACCENT[intent] }}>{INTENT_HEAD[intent].icon}{intents.find((x) => x.value === intent)?.label}</span>
            <h1 className="mt-3 text-[26px] font-semibold tracking-[-0.02em]">{lang === "bn" ? INTENT_HEAD[intent].bn[0] : INTENT_HEAD[intent].en[0]}</h1>
            <p className="mt-1 text-[14px] text-ink-500">{lang === "bn" ? INTENT_HEAD[intent].bn[1] : INTENT_HEAD[intent].en[1]}</p>
            <div className="mt-5 flex justify-center overflow-hidden rounded-[22px] bg-night-900 px-3 py-5 lg:hidden"><IntentPreview intent={intent} d={d} name={f.name.trim()} /></div>
            <div className="mt-6"><IntentForm intent={intent} d={d} set={(p) => setD((x) => ({ ...x, ...p }))} /></div>
            {dTouched && !dOk && <p className="mt-3 text-[12.5px] text-danger-600" role="alert">{intent === "learn" ? tx("Pick at least one path.", "অন্তত একটি পথ বাছুন।") : intent === "buy" ? tx("Add your company name and what you buy.", "প্রতিষ্ঠানের নাম ও কী কেনেন দিন।") : tx("Add a name to continue.", "এগোতে একটি নাম দিন।")}</p>}
            <Button size="lg" className="mt-6 w-full" onClick={() => { setDTouched(true); if (dOk) setStep(2); }}>
              {tx("Continue", "এগিয়ে যান")}
            </Button>
            <p className="mt-3 text-center text-[11.5px] text-ink-400">{tx("You can change all of this later in your profile.", "এসব পরে প্রোফাইলে বদলানো যাবে।")}</p>
          </motion.div>
        )}
        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }}>
            <button onClick={() => setStep(1)} className="mb-4 flex w-fit items-center gap-1 text-[13px] font-medium text-ink-500 hover:text-ink-900">
              <ArrowLeft className="h-4 w-4" />
              {tx("Back", "পিছনে")}
            </button>
            <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{tx("Create your account", "অ্যাকাউন্ট তৈরি করুন")}</h1>
            <form onSubmit={next} className="mt-6 space-y-4" noValidate>
              <Field label={tx("Full name", "পুরো নাম")} htmlFor="name" required error={err("name")}>
                <Input id="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" aria-invalid={!!err("name")} />
              </Field>
              <Field label={viaApi ? tx("Mobile number", "মোবাইল নম্বর") : tx("Mobile number or email", "মোবাইল নম্বর বা ইমেইল")} htmlFor="ident" required error={err("identifier")} hint={viaApi ? tx("We'll send a code to this number. You sign in with a code, no password needed.", "এই নম্বরে কোড পাঠানো হবে। কোড দিয়েই সাইন ইন, পাসওয়ার্ড লাগবে না।") : tx("We'll send a code to verify it.", "যাচাইয়ের জন্য কোড পাঠানো হবে।")}>
                <Input id="ident" value={f.identifier} onChange={(e) => setF({ ...f, identifier: e.target.value })} placeholder={viaApi ? "01XXX XXXXXX" : "01XXX XXXXXX / name@example.com"} autoComplete={viaApi ? "tel" : "username"} inputMode={viaApi ? "tel" : undefined} aria-invalid={!!err("identifier")} />
              </Field>
              {!viaApi && <Field label={tx("Password", "পাসওয়ার্ড")} htmlFor="pw" required error={err("password")}>
                <PasswordInput id="pw" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="new-password" aria-invalid={!!err("password")} />
                <div className="mt-2 flex gap-1" aria-hidden>
                  {[1, 2, 3, 4].map((i) => (
                    <motion.div key={i} className="h-1 flex-1 rounded-full" animate={{ backgroundColor: pwS >= i ? (pwS <= 1 ? "#b42318" : pwS === 2 ? "#cc8622" : "#16794a") : "#e7e9ef" }} />
                  ))}
                </div>
              </Field>}
              <Field label={tx("District", "জেলা")} htmlFor="district">
                <Select id="district" value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })}>
                  {DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {lang === "bn" ? DISTRICTS_BN[d] : d}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="space-y-2.5 rounded-lg border border-line bg-surface p-3.5">
                <Checkbox checked={f.terms} onChange={(v) => setF({ ...f, terms: v })} label={<>{tx("I accept the ", "আমি ")}<Link href="/legal/terms" target="_blank" className="font-medium text-brand-600 underline">{tx("Terms of Use", "ব্যবহারের শর্তাবলি")}</Link>{tx(" (v0.9 DEMO)", " (v0.9 ডেমো) গ্রহণ করছি")}</>} />
                <Checkbox checked={f.privacy} onChange={(v) => setF({ ...f, privacy: v })} label={<>{tx("I accept the ", "আমি ")}<Link href="/legal/privacy" target="_blank" className="font-medium text-brand-600 underline">{tx("Privacy Notice", "গোপনীয়তা নীতি")}</Link>{tx(" (v0.9 DEMO)", " (v0.9 ডেমো) গ্রহণ করছি")}</>} />
                {intent === "sell" && <Checkbox checked={f.seller} onChange={(v) => setF({ ...f, seller: v })} label={tx("I accept the Seller Terms, including moderation and fee rules", "মডারেশন ও ফি নিয়মসহ বিক্রেতা শর্তাবলি গ্রহণ করছি")} />}
                {touched && (errors.terms || errors.privacy || errors.seller) && <p className="text-[12.5px] text-danger-600" role="alert">{errors.terms || errors.privacy || errors.seller}</p>}
                <p className="text-[11.5px] text-ink-400">{tx("We record the version, time and source of each acceptance (FR-IAM-009).", "প্রতিটি সম্মতির সংস্করণ, সময় ও উৎস সংরক্ষণ করা হয় (FR-IAM-009)।")}</p>
              </div>
              <Button type="submit" size="lg" className="w-full" loading={busy}>
                {tx("Send verification code", "যাচাই কোড পাঠান")}
              </Button>
            </form>
          </motion.div>
        )}
        {step === 3 && (
          <motion.div key="s3" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }}>
            <button onClick={() => setStep(2)} className="mb-4 flex w-fit items-center gap-1 text-[13px] font-medium text-ink-500 hover:text-ink-900">
              <ArrowLeft className="h-4 w-4" />
              {tx("Back", "পিছনে")}
            </button>
            <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{tx("Verify your contact", "যোগাযোগ যাচাই করুন")}</h1>
            <p className="mt-1.5 text-[14px] text-ink-500">{tx(`Enter the 6-digit code sent to ${sentTo}.`, `${sentTo}-এ পাঠানো ৬-সংখ্যার কোড দিন।`)}</p>
            <form onSubmit={verify} className="mt-6 space-y-4">
              <OtpInput value={code} onChange={(v) => { setCode(v); setCodeErr(""); }} invalid={!!codeErr} label={tx("Verification code", "যাচাই কোড")} />
              {codeErr && <p className="text-[13px] text-danger-600" role="alert">{codeErr}</p>}
              <Button type="submit" size="lg" className="w-full" loading={busy} disabled={code.length !== 6}>
                <Check className="h-4 w-4" />
                {tx("Verify & create account", "যাচাই করে অ্যাকাউন্ট তৈরি")}
              </Button>
              <button type="button" disabled={busy} onClick={async () => { if (viaApi) { if (await sendApiCode()) { setCode(""); setCodeErr(""); toast.info(tx("New code sent", "নতুন কোড পাঠানো হয়েছে"), f.identifier, true); } return; } const r = await sendOtp(f.identifier, "register"); setSentTo(r.to); setCode(""); setCodeErr(""); toast.info(tx("New code sent", "নতুন কোড পাঠানো হয়েছে"), r.to, true); }} className="w-full text-center text-[13px] font-medium text-brand-600 hover:underline disabled:opacity-50">
                {tx("Resend code", "আবার কোড পাঠান")}
              </button>
            </form>
            {viaApi ? (
              <SimNotice className="mt-5">
                {tx("DEMO server: no SMS is sent yet, so the code is shown here: ", "ডেমো সার্ভার: এখনো এসএমএস যায় না, তাই কোড এখানে দেখানো হলো: ")}
                <b className="tabular" data-testid="api-demo-code">{demoCode || "—"}</b>
                {tx(". The account is created on the DEMO server.", "। অ্যাকাউন্টটি ডেমো সার্ভারে তৈরি হবে।")}
              </SimNotice>
            ) : (
              <SimNotice className="mt-5">
                {tx("DEMO code: ", "ডেমো কোড: ")}
                <b className="tabular">{DEMO_OTP}</b>
                {tx(". The account is stored only in this browser.", "। অ্যাকাউন্টটি শুধু এই ব্রাউজারে সংরক্ষিত থাকে।")}
              </SimNotice>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <span className={cn("hidden")} />
    </div>
  );
}
