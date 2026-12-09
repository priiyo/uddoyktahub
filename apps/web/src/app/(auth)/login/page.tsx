"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ChevronDown, Eye, EyeOff, KeyRound, Smartphone } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Field, Input, Segmented } from "@/components/ui/form";
import { Avatar } from "@/components/ui/avatar";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { DEMO_OTP, DEMO_PASSWORD } from "@/data/seed/people";
import { adoptApiUser, checkOtp, completeLogin, findUser, otpError, passwordLogin, sendOtp, otpTtlMs } from "@/services/auth";
import { API_ENABLED, apiSendOtp, apiVerifyOtp, rememberApiSession, type ApiError } from "@/services/api";
import { ROLES, ROLE_ORDER, canAccess } from "@/lib/rbac";
import { OtpInput } from "@/components/shared/otp-input";
import { BD_PHONE, cn } from "@/lib/utils";
import type { User } from "@/data/types";

const PERSONAS = ["u_rahima", "u_tanvir", "u_nusrat", "u_karim", "u_farhan", "u_sadia", "u_arif", "u_shirin", "u_mahmud", "u_ayesha", "u_jamal"];

function LoginInner() {
  const { tx, L, lang, num } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const users = useApp((s) => s.users);
  const memberships = useApp((s) => s.memberships);
  const [mode, setMode] = useState<"password" | "phone">(API_ENABLED ? "phone" : "password");
  const [showPersonas, setShowPersonas] = useState(false);
  const [step, setStep] = useState<"form" | "otp" | "mfa">("form");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<User | null>(null);
  const [sentTo, setSentTo] = useState("");
  // Real API sign-in (when the site is connected to the backend): DEMO code returned by the server, consent for new accounts.
  const [demoCode, setDemoCode] = useState("");
  const [needConsent, setNeedConsent] = useState(false);
  const [consent, setConsent] = useState(false);
  const viaApi = API_ENABLED && mode === "phone";

  async function apiSend() {
    try {
      const r = await apiSendOtp(identifier);
      setDemoCode(r.demoCode ?? "");
      setSentTo(r.phoneNumber);
      return true;
    } catch (e) {
      setErr((e as ApiError).status === 429 ? tx("Please wait a minute before asking for another code.", "নতুন কোড চাওয়ার আগে এক মিনিট অপেক্ষা করুন।") : (e as ApiError).detail || tx("Could not reach the server.", "সার্ভারে পৌঁছানো যায়নি।"));
      return false;
    }
  }

  function finish(u: User, mfa: boolean) {
    completeLogin(u.id, mfa);
    const st = useApp.getState();
    const role = st.session.role ?? memberships.find((m) => m.userId === u.id)?.roles[0] ?? null;
    toast.success(tx(`Welcome, ${u.name.split(" ")[0]}`, `স্বাগতম, ${u.nameBn.split(" ")[0]}`));
    // A stale ?next= (e.g. left over from another persona's session) must never land the user on a lock page:
    // honour it only when the active role can open it, otherwise go to that role's own dashboard.
    const next = params.get("next");
    const safeNext = next && next.startsWith("/") && !next.startsWith("//") && canAccess(next.split(/[?#]/)[0], role) ? next : null;
    const dest = safeNext ?? (role ? ROLES[role].home : "/app");
    router.replace(dest);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (mode === "phone") {
      if (!BD_PHONE.test(identifier.replace(/[\s-]/g, ""))) return setErr(tx("Enter a Bangladeshi mobile number like 01712 345678.", "০১৭১২ ৩৪৫৬৭৮-এর মতো বাংলাদেশি মোবাইল নম্বর দিন।"));
      setBusy(true);
      if (API_ENABLED) {
        const ok = await apiSend();
        setBusy(false);
        if (ok) setStep("otp");
        return;
      }
      const u = findUser(identifier);
      const r = await sendOtp(identifier, "login");
      setBusy(false);
      setPending(u ?? null);
      setSentTo(r.to);
      setStep("otp");
      return;
    }
    if (!identifier || !password) return setErr(tx("Enter your email or phone and password.", "ইমেইল বা ফোন এবং পাসওয়ার্ড দিন।"));
    setBusy(true);
    const r = await passwordLogin(identifier, password);
    setBusy(false);
    if (!r.ok) {
      setErr(
        r.error === "locked"
          ? tx("Too many attempts. This account is locked for 5 minutes.", "অনেকবার চেষ্টা হয়েছে। অ্যাকাউন্টটি ৫ মিনিটের জন্য লক।")
          : r.error === "suspended"
            ? tx("This account is suspended. Contact support.", "অ্যাকাউন্টটি স্থগিত। সাপোর্টে যোগাযোগ করুন।")
            : tx("Email/phone or password is incorrect.", "ইমেইল/ফোন বা পাসওয়ার্ড সঠিক নয়।"),
      );
      return;
    }
    if (r.next === "mfa") {
      setPending(r.user);
      setStep("mfa");
      return;
    }
    finish(r.user, false);
  }

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    if (viaApi && step === "otp") {
      if (needConsent && !consent) return setErr(tx("Accept the Terms and Privacy Notice to create your account.", "অ্যাকাউন্ট খুলতে শর্তাবলি ও গোপনীয়তা নীতি মেনে নিন।"));
      setBusy(true);
      try {
        const r = await apiVerifyOtp({ phoneNumber: identifier, code, ...(needConsent ? { acceptTerms: true, acceptPrivacy: true, preferredLocale: lang } : {}) });
        rememberApiSession(r.me);
        const u = adoptApiUser(r.me);
        setBusy(false);
        if (u.mfaEnabled) {
          setPending(u);
          setCode("");
          setStep("mfa");
          return;
        }
        finish(u, false);
      } catch (e) {
        setBusy(false);
        const er = e as ApiError;
        if (er.status === 422) {
          setNeedConsent(true);
          setErr(tx("No account uses this number yet. Accept the terms below to create one.", "এই নম্বরে এখনো অ্যাকাউন্ট নেই। নিচের শর্ত মেনে নিয়ে নতুন অ্যাকাউন্ট খুলুন।"));
        } else setErr(er.status === 403 ? er.detail : tx("The code is wrong or has expired. Send a new code.", "কোডটি ভুল বা মেয়াদোত্তীর্ণ। নতুন কোড পাঠান।"));
      }
      return;
    }
    setBusy(true);
    const res = await checkOtp(code, step === "otp" ? "login" : undefined);
    setBusy(false);
    if (res !== "ok") {
      setErr(otpError(res, tx));
      return;
    }
    if (step === "otp" && !pending) {
      setErr(tx("No account uses this number. Create one instead.", "এই নম্বরে কোনো অ্যাকাউন্ট নেই। নতুন অ্যাকাউন্ট খুলুন।"));
      return;
    }
    if (step === "otp" && pending?.mfaEnabled) {
      setCode("");
      setStep("mfa");
      return;
    }
    finish(pending!, step === "mfa");
  }

  return (
    <div>
      <AnimatePresence mode="wait">
        {step === "form" ? (
          <motion.div key="form" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.22 }}>
            <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{tx("Sign in", "সাইন ইন")}</h1>
            <p className="mt-1 text-[14px] text-ink-500">
              {tx("New here? ", "নতুন? ")}
              <Link href="/register" className="font-medium text-brand-600 hover:underline">
                {tx("Create an account", "অ্যাকাউন্ট খুলুন")}
              </Link>
            </p>
            <div className="mt-6" />
            <Segmented
              id="login-mode"
              value={mode}
              onChange={(v) => {
                setMode(v);
                setErr("");
              }}
              options={[
                { value: "password", label: tx("Password", "পাসওয়ার্ড") },
                { value: "phone", label: tx("Mobile OTP", "মোবাইল ওটিপি") },
              ]}
            />
            <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
              <Field label={mode === "phone" ? tx("Mobile number", "মোবাইল নম্বর") : tx("Email or mobile", "ইমেইল বা মোবাইল")} htmlFor="id">
                <Input
                  id="id"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={mode === "phone" ? "01XXX XXXXXX" : "name@example.com"}
                  autoComplete="username"
                  inputMode={mode === "phone" ? "tel" : "email"}
                  leading={mode === "phone" ? <Smartphone className="h-4 w-4" /> : undefined}
                  aria-invalid={!!err}
                />
              </Field>
              {mode === "password" && (
                <Field
                  label={
                    <span className="flex w-full justify-between">
                      {tx("Password", "পাসওয়ার্ড")}
                      <Link href="/reset-password" className="text-[12.5px] font-medium text-brand-600 hover:underline">
                        {tx("Forgot password?", "পাসওয়ার্ড ভুলে গেছেন?")}
                      </Link>
                    </span>
                  }
                  htmlFor="pw"
                >
                  <Input
                    id="pw"
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    leading={<KeyRound className="h-4 w-4" />}
                    aria-invalid={!!err}
                    trailing={
                      <button type="button" onClick={() => setShow(!show)} className="rounded p-1 text-ink-400 hover:text-ink-700" aria-label={show ? tx("Hide password", "পাসওয়ার্ড লুকান") : tx("Show password", "পাসওয়ার্ড দেখান")}>
                        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    }
                  />
                </Field>
              )}
              <AnimatePresence>
                {err && (
                  <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="rounded-md bg-danger-50 px-3 py-2 text-[13px] text-danger-600" role="alert">
                    {err}
                  </motion.p>
                )}
              </AnimatePresence>
              <Button type="submit" size="lg" className="w-full" loading={busy}>
                {mode === "phone" ? tx("Send code", "কোড পাঠান") : tx("Sign in", "সাইন ইন")}
              </Button>
            </form>
            {viaApi && (
              <p className="mt-3 rounded-md bg-brand-50 px-3 py-2 text-[12.5px] text-brand-700" data-testid="api-signin-note">
                {tx("Mobile OTP signs you in on the real UddoyktaHub server (DEMO data). Workspaces still use sample data in this browser.", "মোবাইল ওটিপি আসল উদ্যোক্তাহাব সার্ভারে সাইন ইন করে (ডেমো ডেটা)। ওয়ার্কস্পেসগুলো এখনো এই ব্রাউজারের নমুনা ডেটা ব্যবহার করে।")}
              </p>
            )}
            <SimNotice className="mt-5">
              {tx("Password: ", "পাসওয়ার্ড: ")}
              <b>{DEMO_PASSWORD}</b>
              {tx(" · Code: ", " · কোড: ")}
              <b className="tabular">{DEMO_OTP}</b>
              {tx(". Five wrong passwords lock the account for 5 minutes.", "। পাঁচবার ভুল পাসওয়ার্ডে অ্যাকাউন্ট ৫ মিনিট লক হয়।")}
            </SimNotice>
            <button type="button" id="personas" onClick={() => setShowPersonas(!showPersonas)} aria-expanded={showPersonas} className="mt-6 flex w-full items-center justify-between rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[13.5px] font-medium text-ink-800 hover:border-line-strong">
              {tx("Try the demo as a persona", "ডেমো পারসোনা হিসেবে দেখুন")}
              <ChevronDown className={cn("h-4 w-4 text-ink-400 transition-transform", showPersonas && "rotate-180")} />
            </button>
            {showPersonas && (
            <div className="mt-2.5">
              <div className="grid grid-cols-2 gap-1.5">
                {PERSONAS.map((id) => {
                  const u = users.find((x) => x.id === id);
                  if (!u) return null;
                  const roles = [...new Set(memberships.filter((m) => m.userId === id).flatMap((m) => m.roles))];
                  const main = ROLE_ORDER.find((r) => roles.includes(r))!;
                  const on = identifier === u.email;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setMode("password");
                        setIdentifier(u.email);
                        setPassword(DEMO_PASSWORD);
                        setErr("");
                        document.getElementById("login-mode")?.scrollIntoView({ behavior: "smooth", block: "center" });
                      }}
                      className={cn("flex min-w-0 items-center gap-2 rounded-xl border p-2 text-left transition-all duration-150", on ? "border-brand-500 bg-brand-50/70 shadow-[0_0_0_3px_rgba(29,122,101,0.12)]" : "border-line bg-surface hover:border-line-strong")}
                    >
                      <Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={28} />
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium">{lang === "bn" ? u.nameBn : u.name}</span>
                        <span className="block truncate text-[11.5px] text-ink-500">
                          {L(ROLES[main].name)}
                          {roles.length > 1 && ` +${roles.length - 1}`}
                          {u.mfaEnabled && " · MFA"}
                        </span>
                      </span>
                    </button>
                  );
                })}
                <div data-testid="persona-investor" className="flex min-w-0 items-center gap-2 rounded-xl border border-dashed border-line p-2 text-left opacity-80">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-100 text-[11px] font-semibold text-ink-500">IP</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium">{tx("Investor / partner", "বিনিয়োগকারী / অংশীদার")}</span>
                    <span className="block truncate text-[11.5px] text-ink-500">{tx("Coming soon", "শীঘ্রই আসছে")}</span>
                  </span>
                </div>
              </div>
              <Link href="/" className="mt-2 inline-block text-[12.5px] font-medium text-ink-500 hover:text-ink-900">
                {tx("or continue as a Visitor (no sign-in) →", "অথবা দর্শনার্থী হিসেবে চালিয়ে যান (সাইন ইন ছাড়া) →")}
              </Link>
            </div>
            )}

          </motion.div>
        ) : (
          <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.22 }}>
            <button
              onClick={() => {
                setStep("form");
                setCode("");
                setErr("");
              }}
              className="mb-6 inline-flex items-center gap-1 text-[13px] font-medium text-ink-500 hover:text-ink-900"
            >
              <ArrowLeft className="h-4 w-4" />
              {tx("Back", "পিছনে")}
            </button>
            <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{step === "mfa" ? tx("Two-step verification", "দুই-ধাপ যাচাই") : tx("Enter the code", "কোডটি দিন")}</h1>
            <p className="mt-1.5 text-[14px] text-ink-500">
              {step === "mfa"
                ? tx("Your role is privileged. Enter the 6-digit code from your authenticator app.", "আপনার ভূমিকা বিশেষ অধিকারসম্পন্ন। অথেন্টিকেটর অ্যাপের ৬-সংখ্যার কোড দিন।")
                : tx(`We sent a 6-digit code to ${sentTo}. It expires in ${Math.round(otpTtlMs() / 60000)} minutes.`, `${sentTo}-এ ৬-সংখ্যার কোড পাঠানো হয়েছে। ${num(Math.round(otpTtlMs() / 60000))} মিনিটে মেয়াদ শেষ হবে।`)}
            </p>
            <form onSubmit={submitCode} className="mt-6 space-y-4">
              <OtpInput
                value={code}
                onChange={(v) => {
                  setCode(v);
                  setErr("");
                }}
                invalid={!!err}
                label={tx("Verification code", "যাচাই কোড")}
              />
              {viaApi && needConsent && step === "otp" && (
                <label className="flex items-start gap-2 text-[13px] text-ink-700">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand-600" />
                  <span>
                    {tx("I accept the ", "আমি ")}
                    <Link href="/legal/terms" className="font-medium text-brand-600 hover:underline">{tx("Terms", "শর্তাবলি")}</Link>
                    {tx(" and the ", " ও ")}
                    <Link href="/legal/privacy" className="font-medium text-brand-600 hover:underline">{tx("Privacy Notice", "গোপনীয়তা নীতি")}</Link>
                    {tx(".", " মেনে নিচ্ছি।")}
                  </span>
                </label>
              )}
              {err && <p className="text-[13px] text-danger-600" role="alert">{err}</p>}
              <Button type="submit" size="lg" className="w-full" loading={busy} disabled={code.length !== 6}>
                {tx("Verify and continue", "যাচাই করে এগিয়ে যান")}
              </Button>
              {step === "otp" && (
                <button type="button" onClick={async () => { setErr(""); if (viaApi ? !(await apiSend()) : (await sendOtp(identifier, "login"), false)) return; setCode(""); toast.info(tx("New code sent", "নতুন কোড পাঠানো হয়েছে"), sentTo, true); }} className="w-full text-center text-[13px] font-medium text-brand-600 hover:underline">
                  {tx("Resend code", "আবার কোড পাঠান")}
                </button>
              )}
            </form>
            {viaApi && step === "otp" ? (
              <SimNotice className="mt-5">
                {tx("Real server sign-in. No SMS gateway is connected yet, so the server shows the code here: ", "আসল সার্ভারে সাইন ইন। এখনো এসএমএস গেটওয়ে যুক্ত হয়নি, তাই সার্ভার কোডটি এখানে দেখাচ্ছে: ")}
                <b className="tabular" data-testid="api-demo-code">{demoCode || "—"}</b>
              </SimNotice>
            ) : (
              <SimNotice className="mt-5">
                {tx("Code: ", "কোড: ")}
                <b className="tabular">{DEMO_OTP}</b>
                {tx(" · No SMS or email is sent (simulated outbox).", " · কোনো এসএমএস বা ইমেইল পাঠানো হয় না (অনুকরণকৃত আউটবক্স)।")}
              </SimNotice>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
