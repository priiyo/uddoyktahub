"use client";
import { useState } from "react";
import { Download, KeyRound, LogOut, ShieldCheck, Smartphone, Trash2, UserRound } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/form";
import { Tabs } from "@/components/ui/tabs";
import { PhotoPicker } from "@/components/shared/photo-picker";
import { Dialog } from "@/components/ui/dialog";
import { SimNotice } from "@/components/ui/demo";
import { StatusBadge } from "@/components/shared/status";
import { toast } from "@/components/ui/toast";
import { DISTRICTS, DISTRICTS_BN } from "@/data/seed/people";
import { ROLES } from "@/lib/rbac";
import { audit } from "@/services/core";
import { checkOtp, demoHash, findUser, otpError, sendOtp } from "@/services/auth";
import { OtpInput } from "@/components/shared/otp-input";
import { PasswordInput } from "@/components/shared/password-input";
import { BD_PHONE, normalizeBdPhone } from "@/lib/utils";
import { DEMO_OTP } from "@/data/seed/people";
import { downloadText } from "@/lib/download";
import { answerInvite, myInvites } from "@/services/org";
import { ServerAccount } from "@/components/account/server-account";

/** S-03 Account: profile, security (MFA, password, sessions), consents, data export and deletion request (FR-IAM-*, FR-GOV-001/002). */
export default function Account() {
  const { tx, L, lang, dateTime, date } = useI18n();
  const { user, memberships } = useSession();
  const st = useApp();
  const [tab, setTab] = useState<"profile" | "security" | "privacy">("profile");
  const [p, setP] = useState(() => ({ name: user?.name ?? "", nameBn: user?.nameBn ?? "", phone: user?.phone ?? "", district: user?.district ?? "Dhaka", langPref: user?.langPref ?? "en" }));
  const [pw, setPw] = useState({ cur: "", next: "", again: "" });
  const [del, setDel] = useState(false);
  const [phoneErr, setPhoneErr] = useState("");
  const [verify, setVerify] = useState<{ to: string } | null>(null);
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState("");
  const [revoked, setRevoked] = useState(false);
  if (!user) return null;
  const commit = (phone: string) => { st.patch("users", user.id, { ...p, phone }); if (p.langPref !== lang) st.setLang(p.langPref); audit("account.update", "user", user.id, phone !== user.phone ? { detail: "mobile changed after re-verification" } : undefined); toast.success(tx("Profile saved", "প্রোফাইল সংরক্ষিত")); };
  const save = async () => {
    const phone = normalizeBdPhone(p.phone);
    if (phone === user.phone) return commit(user.phone);
    // FR-IAM-010: a protected identifier is validated and re-verified before it changes.
    if (!BD_PHONE.test(p.phone.replace(/[\s-]/g, ""))) return setPhoneErr(tx("Enter a Bangladeshi mobile like 01712 345678", "০১৭১২ ৩৪৫৬৭৮-এর মতো বাংলাদেশি মোবাইল দিন"));
    const other = findUser(phone);
    if (other && other.id !== user.id) return setPhoneErr(tx("Another account already uses this number", "এই নম্বর অন্য অ্যাকাউন্টে ব্যবহৃত"));
    const r = await sendOtp(phone, "contact");
    setCode(""); setCodeErr(""); setVerify({ to: r.to });
  };
  const confirmPhone = async () => {
    const res = await checkOtp(code, "contact");
    if (res !== "ok") return setCodeErr(otpError(res, tx));
    setVerify(null); commit(normalizeBdPhone(p.phone)); setP((x) => ({ ...x, phone: normalizeBdPhone(p.phone) }));
  };
  const strong = pw.next.length >= 8 && /\d/.test(pw.next) && /[A-Z]/.test(pw.next) && /[a-z]/.test(pw.next);
  const sessions = [{ d: tx("This browser", "এই ব্রাউজার"), at: new Date().toISOString(), cur: true }, ...(revoked ? [] : [{ d: "Android · Chrome", at: user.lastActiveAt, cur: false }])];
  const openDsr = st.tickets.some((t) => t.userId === user.id && /deletion request/i.test(t.subject) && t.status !== "closed" && t.status !== "resolved");
  const exportData = () => {
    const mine = { user: { ...user, pw: undefined }, memberships, orders: st.orders.filter((o) => o.buyerId === user.id || o.sellerId === user.id), enrollments: st.enrollments.filter((e) => e.userId === user.id), certificates: st.certificates.filter((c) => c.userId === user.id), tickets: st.tickets.filter((t) => t.userId === user.id), note: "DEMO export of sample data" };
    downloadText(`my-data-${user.id}.json`, JSON.stringify(mine, null, 2), "application/json");
    audit("dsr.export", "user", user.id, { severity: "notice" });
    toast.success(tx("Your data was downloaded", "আপনার ডেটা ডাউনলোড হয়েছে"));
  };
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={tx("Account", "অ্যাকাউন্ট")} subtitle={tx("Your profile, sign-in security and privacy.", "আপনার প্রোফাইল, সাইন-ইন নিরাপত্তা ও গোপনীয়তা।")} />
      <ServerAccount />
      {myInvites(user).length > 0 && (
        <Card className="mb-4 border-brand-500/30 p-4">
          <p className="mb-2 text-[14px] font-semibold text-ink-900">{tx("Organization invitations", "প্রতিষ্ঠানের আমন্ত্রণ")}</p>
          <ul className="divide-y divide-line">
            {myInvites(user).map(({ org, invite }) => (
              <li key={invite.id} className="flex flex-wrap items-center gap-2 py-2 text-[13px]">
                <span className="min-w-0 flex-1">{L(org.name)}<span className="block text-[12px] text-ink-500">{tx("Roles: ", "ভূমিকা: ")}{invite.roles.map((r) => L(ROLES[r].short)).join(", ")}</span></span>
                <Button size="sm" variant="ghost" onClick={() => { answerInvite(user, org.id, invite.id, false); toast.info(tx("Invitation declined", "আমন্ত্রণ প্রত্যাখ্যাত")); }}>{tx("Decline", "প্রত্যাখ্যান")}</Button>
                <Button size="sm" onClick={() => { answerInvite(user, org.id, invite.id, true); toast.success(tx("You joined " + org.name.en, org.name.bn + "-এ যোগ দিয়েছেন"), tx("Switch to it from the workspace menu.", "ওয়ার্কস্পেস মেনু থেকে পরিবর্তন করুন।"), true); }}>{tx("Accept", "গ্রহণ")}</Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Tabs id="acc" value={tab} onChange={setTab} tabs={[{ value: "profile", label: tx("Profile", "প্রোফাইল") }, { value: "security", label: tx("Security", "নিরাপত্তা") }, { value: "privacy", label: tx("Privacy and data", "গোপনীয়তা ও ডেটা") }]} />
      <div className="mt-4 space-y-4">
        {tab === "profile" && (
          <Card className="p-5">
            <div className="mb-5"><p className="text-[16px] font-semibold text-ink-900">{L({ en: user.name, bn: user.nameBn })}</p><p className="text-[13px] text-ink-500">{user.email} · {tx("roles:", "ভূমিকা:")} {Array.from(new Set(memberships.flatMap((m) => m.roles))).map((r) => L(ROLES[r].short)).join(", ")}</p><div className="mt-4"><PhotoPicker user={user} /></div></div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={tx("Name (English)", "নাম (ইংরেজি)")} required><Input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
              <Field label={tx("Name (Bangla)", "নাম (বাংলা)")}><Input value={p.nameBn} onChange={(e) => setP({ ...p, nameBn: e.target.value })} /></Field>
              <Field label={tx("Mobile", "মোবাইল")} hint={tx("Sample number only. A new number is verified with a code.", "শুধু নমুনা নম্বর। নতুন নম্বর কোড দিয়ে যাচাই হয়।")} error={phoneErr}><Input value={p.phone} inputMode="tel" aria-invalid={!!phoneErr} onChange={(e) => { setP({ ...p, phone: e.target.value }); setPhoneErr(""); }} /></Field>
              <Field label={tx("District", "জেলা")}><Select value={p.district} onChange={(e) => setP({ ...p, district: e.target.value })}>{DISTRICTS.map((d) => <option key={d} value={d}>{lang === "bn" ? DISTRICTS_BN[d] ?? d : d}</option>)}</Select></Field>
              <Field label={tx("Language", "ভাষা")}><Select value={p.langPref} onChange={(e) => setP({ ...p, langPref: e.target.value as "en" | "bn" })}><option value="en">English</option><option value="bn">বাংলা</option></Select></Field>
            </div>
            <div className="mt-5 flex justify-end"><Button onClick={save} disabled={p.name.trim().length < 2}><UserRound className="h-4 w-4" />{tx("Save profile", "প্রোফাইল সংরক্ষণ")}</Button></div>
          </Card>
        )}
        {tab === "security" && (<>
          <Card className="flex flex-wrap items-center gap-4 p-5">
            <ShieldCheck className="h-6 w-6 text-brand-600" />
            <div className="flex-1"><p className="font-semibold text-ink-900">{tx("Two-step verification", "দুই-ধাপ যাচাই")}</p><p className="text-[12.5px] text-ink-500">{tx("Ask for a one-time code at sign-in. Required for staff roles (working assumption).", "সাইন-ইনে এককালীন কোড চাওয়া হবে। স্টাফ ভূমিকায় বাধ্যতামূলক (কার্যকর অনুমান)।")}</p></div>
            <Switch checked={user.mfaEnabled} onChange={(v) => { st.patch("users", user.id, { mfaEnabled: v }); audit(v ? "mfa.enable" : "mfa.disable", "user", user.id, { severity: v ? "info" : "warning" }); toast.success(v ? tx("Two-step verification on", "দুই-ধাপ যাচাই চালু") : tx("Two-step verification off", "দুই-ধাপ যাচাই বন্ধ")); }} label={tx("Two-step verification", "দুই-ধাপ যাচাই")} />
          </Card>
          <Card className="space-y-3 p-5">
            <p className="flex items-center gap-2 font-semibold text-ink-900"><KeyRound className="h-4 w-4" />{tx("Change password", "পাসওয়ার্ড পরিবর্তন")}</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field label={tx("Current", "বর্তমান")}><PasswordInput autoComplete="current-password" value={pw.cur} onChange={(e) => setPw({ ...pw, cur: e.target.value })} /></Field>
              <Field label={tx("New", "নতুন")} error={pw.next && !strong ? tx("Use 8+ characters with upper and lower case and a number", "বড় ও ছোট হাতের অক্ষর এবং সংখ্যাসহ ৮+ অক্ষর ব্যবহার করুন") : undefined}><PasswordInput autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
              <Field label={tx("Repeat new", "আবার নতুন")} error={pw.again && pw.again !== pw.next ? tx("Does not match", "মেলেনি") : undefined}><PasswordInput autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} /></Field>
            </div>
            <div className="flex justify-end"><Button variant="secondary" disabled={!pw.cur || !strong || pw.next !== pw.again} onClick={() => { const ok = user.pw ? user.pw === demoHash(pw.cur) : pw.cur === "Demo@1234"; if (!ok) { toast.error(tx("Current password is wrong", "বর্তমান পাসওয়ার্ড ভুল")); return; } st.patch("users", user.id, { pw: demoHash(pw.next) }); audit("password.change", "user", user.id, { severity: "notice" }); setPw({ cur: "", next: "", again: "" }); toast.success(tx("Password changed", "পাসওয়ার্ড পরিবর্তন হয়েছে")); }}>{tx("Update password", "পাসওয়ার্ড হালনাগাদ")}</Button></div>
          </Card>
          <Card className="p-5">
            <p className="mb-2 flex items-center gap-2 font-semibold text-ink-900"><Smartphone className="h-4 w-4" />{tx("Signed-in devices", "সাইন-ইন করা ডিভাইস")}</p>
            <ul className="divide-y divide-line">{sessions.map((s, i) => <li key={i} className="flex items-center gap-3 py-2.5 text-[13px]"><span className="flex-1">{s.d}<span className="block text-[12px] text-ink-400">{dateTime(s.at)}</span></span>{s.cur ? <StatusBadge status="active" /> : <Button size="sm" variant="ghost" onClick={() => { setRevoked(true); audit("session.revoke", "user", user.id); toast.success(tx("Signed out of that device", "ওই ডিভাইস থেকে সাইন আউট")); }}><LogOut className="h-4 w-4" />{tx("Sign out", "সাইন আউট")}</Button>}</li>)}</ul>
          </Card>
        </>)}
        {tab === "privacy" && (<>
          <Card className="p-5">
            <p className="font-semibold text-ink-900">{tx("Consents you gave", "আপনার দেওয়া সম্মতি")}</p>
            {(user.consents ?? []).length === 0 ? <p className="mt-1 text-[13px] text-ink-500">{tx("Seed persona: terms v1.0 and privacy v1.0 accepted at sign-up (sample).", "সিড পারসোনা: সাইন-আপে শর্তাবলি v1.0 ও গোপনীয়তা v1.0 গৃহীত (নমুনা)।")}</p> : <ul className="mt-2 divide-y divide-line">{user.consents!.map((c, i) => <li key={i} className="flex justify-between py-2 text-[13px]"><span>{c.doc} v{c.version}</span><span className="text-ink-500">{date(c.at)} · {c.source}</span></li>)}</ul>}
          </Card>
          <Card className="flex flex-wrap items-center gap-4 p-5"><Download className="h-5 w-5 text-ink-500" /><div className="flex-1"><p className="font-semibold text-ink-900">{tx("Download my data", "আমার ডেটা ডাউনলোড")}</p><p className="text-[12.5px] text-ink-500">{tx("A copy of your profile, orders, learning and tickets as JSON.", "আপনার প্রোফাইল, অর্ডার, শেখা ও টিকিটের JSON কপি।")}</p></div><Button variant="secondary" onClick={exportData}>{tx("Download", "ডাউনলোড")}</Button></Card>
          <Card className="flex flex-wrap items-center gap-4 border-danger-600/20 p-5"><Trash2 className="h-5 w-5 text-danger-600" /><div className="flex-1"><p className="font-semibold text-ink-900">{tx("Delete my account", "আমার অ্যাকাউন্ট মুছুন")}</p><p className="text-[12.5px] text-ink-500">{tx("Creates a deletion request. Financial records are kept for the legal retention period (pending policy).", "মুছে ফেলার অনুরোধ তৈরি হবে। আর্থিক রেকর্ড আইনি সংরক্ষণকাল পর্যন্ত রাখা হয় (নীতিমালা বাকি)।")}</p></div>{openDsr ? <span className="text-[12.5px] font-medium text-ink-500">{tx("Request sent. Support will contact you.", "অনুরোধ পাঠানো হয়েছে। সাপোর্ট যোগাযোগ করবে।")}</span> : <Button variant="ghost" className="text-danger-600" onClick={() => setDel(true)}>{tx("Request deletion", "মুছে ফেলার অনুরোধ")}</Button>}</Card>
          <SimNotice>{tx("Retention periods and the data-protection basis are pending legal review.", "সংরক্ষণকাল ও তথ্য-সুরক্ষার ভিত্তি আইনি পর্যালোচনার অপেক্ষায়।")}</SimNotice>
        </>)}
      </div>
      <Dialog open={!!verify} onOpenChange={(o) => !o && setVerify(null)} size="sm" title={tx("Verify your new mobile", "নতুন মোবাইল যাচাই করুন")} description={tx(`Enter the 6-digit code sent to ${verify?.to ?? ""}.`, `${verify?.to ?? ""}-এ পাঠানো ৬-সংখ্যার কোড দিন।`)}
        footer={<><Button variant="ghost" onClick={() => setVerify(null)}>{tx("Cancel", "বাতিল")}</Button><Button onClick={confirmPhone} disabled={code.length !== 6}>{tx("Verify and save", "যাচাই করে সংরক্ষণ")}</Button></>}>
        <OtpInput value={code} onChange={(v) => { setCode(v); setCodeErr(""); }} invalid={!!codeErr} label={tx("Verification code", "যাচাই কোড")} />
        {codeErr && <p className="mt-2 text-[13px] text-danger-600" role="alert">{codeErr}</p>}
        <SimNotice className="mt-3">{tx("DEMO code: ", "ডেমো কোড: ")}<b className="tabular">{DEMO_OTP}</b></SimNotice>
      </Dialog>
      <Dialog open={del} onOpenChange={setDel} size="sm" title={tx("Request account deletion?", "অ্যাকাউন্ট মুছে ফেলার অনুরোধ?")} description={tx("Support will confirm by email within 30 days. Open orders must be finished first.", "সাপোর্ট ৩০ দিনের মধ্যে ইমেইলে নিশ্চিত করবে। খোলা অর্ডার আগে শেষ করতে হবে।")}
        footer={<><Button variant="ghost" onClick={() => setDel(false)}>{tx("Keep account", "অ্যাকাউন্ট রাখুন")}</Button><Button variant="danger" onClick={() => { audit("dsr.delete.request", "user", user.id, { severity: "warning" }); st.add("tickets", { id: `tk_dsr_${Date.now()}`, code: `TCK-2026-${String(Date.now()).slice(-4)}`, userId: user.id, subject: "Account deletion request (DSR)", category: "account", priority: "normal", status: "open", createdAt: new Date().toISOString(), slaDueAt: new Date(Date.now() + 864e5).toISOString(), messages: [{ at: new Date().toISOString(), by: user.id, text: "Please delete my account and personal data." }] }); setDel(false); toast.success(tx("Request sent to support", "অনুরোধ সাপোর্টে পাঠানো হয়েছে")); }}>{tx("Send request", "অনুরোধ পাঠান")}</Button></>} />
    </div>
  );
}
