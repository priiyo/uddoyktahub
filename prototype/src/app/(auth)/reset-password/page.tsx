"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2 } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { OtpInput } from "@/components/shared/otp-input";
import { DEMO_OTP } from "@/data/seed/people";
import { checkOtp, demoHash, findUser, otpError, sendOtp } from "@/services/auth";
import { PasswordInput } from "@/components/shared/password-input";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";

export default function ResetPassword() {
  const { tx } = useI18n();
  const patch = useApp((s) => s.patch);
  const [step, setStep] = useState(0);
  const [id, setId] = useState("");
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [to, setTo] = useState("");
  const anim = { initial: { opacity: 0, x: 16 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -16 }, transition: { duration: 0.22 } };

  return (
    <div>
      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.form key="0" {...anim} onSubmit={async (e) => { e.preventDefault(); if (!id.trim()) return setErr(tx("Enter your email or mobile.", "ইমেইল বা মোবাইল দিন।")); setBusy(true); const r = await sendOtp(id, "reset"); setBusy(false); setTo(r.to); setStep(1); }} className="space-y-4">
            <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{tx("Reset your password", "পাসওয়ার্ড রিসেট করুন")}</h1>
            <p className="text-[14px] text-ink-500">{tx("We'll send a code to your verified email or mobile. For your security we show the same message whether or not an account exists.", "আপনার যাচাইকৃত ইমেইল বা মোবাইলে কোড পাঠানো হবে। নিরাপত্তার জন্য অ্যাকাউন্ট থাকুক বা না থাকুক একই বার্তা দেখানো হয়।")}</p>
            <Field label={tx("Email or mobile", "ইমেইল বা মোবাইল")} htmlFor="rid" error={err}>
              <Input id="rid" value={id} onChange={(e) => { setId(e.target.value); setErr(""); }} autoComplete="username" />
            </Field>
            <Button type="submit" size="lg" className="w-full" loading={busy}>{tx("Send code", "কোড পাঠান")}</Button>
            <Link href="/login" className="block text-center text-[13.5px] font-medium text-brand-600 hover:underline">{tx("Back to sign in", "সাইন ইনে ফিরুন")}</Link>
          </motion.form>
        )}
        {step === 1 && (
          <motion.form key="1" {...anim} onSubmit={async (e) => { e.preventDefault(); setBusy(true); const res = await checkOtp(code, "reset"); setBusy(false); if (res !== "ok") return setErr(otpError(res, tx)); setErr(""); setStep(2); }} className="space-y-4">
            <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{tx("Check your messages", "বার্তা দেখুন")}</h1>
            <p className="text-[14px] text-ink-500">{tx(`If an account exists, a code was sent to ${to}.`, `অ্যাকাউন্ট থাকলে ${to}-এ কোড পাঠানো হয়েছে।`)}</p>
            <OtpInput value={code} onChange={(v) => { setCode(v); setErr(""); }} invalid={!!err} label={tx("Code", "কোড")} />
            {err && <p className="text-[13px] text-danger-600" role="alert">{err}</p>}
            <Button type="submit" size="lg" className="w-full" loading={busy} disabled={code.length !== 6}>{tx("Continue", "এগিয়ে যান")}</Button>
            <button type="button" disabled={busy} onClick={async () => { const r = await sendOtp(id, "reset"); setTo(r.to); setCode(""); setErr(""); toast.info(tx("New code sent", "নতুন কোড পাঠানো হয়েছে"), r.to, true); }} className="w-full text-center text-[13px] font-medium text-brand-600 hover:underline disabled:opacity-50">{tx("Resend code", "আবার কোড পাঠান")}</button>
            <SimNotice>{tx("DEMO code: ", "ডেমো কোড: ")}<b className="tabular">{DEMO_OTP}</b></SimNotice>
          </motion.form>
        )}
        {step === 2 && (
          <motion.form key="2" {...anim} onSubmit={(e) => { e.preventDefault(); if (pw.length < 8 || !/\d/.test(pw) || !/[A-Z]/.test(pw) || !/[a-z]/.test(pw)) return setErr(tx("Use 8+ characters with upper and lower case and a number", "বড় ও ছোট হাতের অক্ষর এবং সংখ্যাসহ ৮+ অক্ষর ব্যবহার করুন")); if (pw !== pw2) return setErr(tx("Passwords don't match.", "পাসওয়ার্ড মেলেনি।")); const u = findUser(id); if (u) { patch("users", u.id, { pw: demoHash(pw), failedLogins: 0, lockedUntil: undefined }); audit("auth.password.reset", "user", u.id, { severity: "notice", detail: "Other sessions revoked (DEMO)" }); } setStep(3); }} className="space-y-4">
            <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{tx("Choose a new password", "নতুন পাসওয়ার্ড দিন")}</h1>
            <Field label={tx("New password", "নতুন পাসওয়ার্ড")} htmlFor="np"><PasswordInput id="np" value={pw} onChange={(e) => { setPw(e.target.value); setErr(""); }} autoComplete="new-password" /></Field>
            <Field label={tx("Confirm password", "পাসওয়ার্ড নিশ্চিত করুন")} htmlFor="np2" error={err}><PasswordInput id="np2" value={pw2} onChange={(e) => { setPw2(e.target.value); setErr(""); }} autoComplete="new-password" /></Field>
            <Button type="submit" size="lg" className="w-full">{tx("Update password", "পাসওয়ার্ড হালনাগাদ")}</Button>
          </motion.form>
        )}
        {step === 3 && (
          <motion.div key="3" {...anim} className="text-center">
            <motion.div initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-50 text-success-600"><CheckCircle2 className="h-7 w-7" /></motion.div>
            <h1 className="mt-4 text-[24px] font-semibold">{tx("Password updated", "পাসওয়ার্ড হালনাগাদ হয়েছে")}</h1>
            <p className="mt-1 text-[14px] text-ink-500">{tx("Other sessions were signed out for safety.", "নিরাপত্তার জন্য অন্যান্য সেশন সাইন আউট করা হয়েছে।")}</p>
            <Link href="/login"><Button size="lg" className="mt-6 w-full">{tx("Sign in", "সাইন ইন")}</Button></Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
