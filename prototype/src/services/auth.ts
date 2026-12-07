import { useApp } from "@/store";
import { renderTemplate } from "@/services/templates";
import { DEMO_OTP, DEMO_PASSWORD } from "@/data/seed/people";
import { BD_PHONE, normalizeBdPhone, maskEmail, maskPhone, uid } from "@/lib/utils";
import { audit, latency, outbox } from "./core";
import type { RoleCode, User } from "@/data/types";

/** Not cryptography. The DEMO never stores real passwords; this only lets locally created demo accounts sign in again. */
export const demoHash = (s: string) => "demo$" + Array.from(s).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);

export function findUser(identifier: string): User | undefined {
  const id = identifier.trim().toLowerCase();
  const phone = normalizeBdPhone(id);
  return useApp.getState().users.find((u) => u.email.toLowerCase() === id || u.phone === phone);
}

export type LoginResult = { ok: true; user: User; next: "mfa" | "otp" | "done" } | { ok: false; error: "not_found" | "bad_password" | "locked" | "suspended" };

export async function passwordLogin(identifier: string, password: string): Promise<LoginResult> {
  await latency(500);
  const u = findUser(identifier);
  // Same message for unknown account and wrong password (anti-enumeration, FR-IAM-001 criteria).
  if (!u) return { ok: false, error: "bad_password" };
  if (u.lockedUntil && new Date(u.lockedUntil) > new Date()) return { ok: false, error: "locked" };
  if (u.status === "suspended") return { ok: false, error: "suspended" };
  const good = u.pw ? u.pw === demoHash(password) : password === DEMO_PASSWORD;
  const st = useApp.getState();
  if (!good) {
    const f = (u.failedLogins ?? 0) + 1;
    st.patch("users", u.id, { failedLogins: f, lockedUntil: f >= 5 ? new Date(Date.now() + 5 * 60_000).toISOString() : undefined });
    audit("auth.login.failed", "user", u.id, { severity: f >= 5 ? "warning" : "notice", detail: `attempt ${f}` });
    return { ok: false, error: f >= 5 ? "locked" : "bad_password" };
  }
  st.patch("users", u.id, { failedLogins: 0, lockedUntil: undefined });
  return { ok: true, user: u, next: u.mfaEnabled ? "mfa" : "done" };
}

export async function sendOtp(identifier: string, purpose: "login" | "register" | "reset") {
  await latency(400);
  const isPhone = BD_PHONE.test(identifier.replace(/[\s-]/g, ""));
  const to = isPhone ? maskPhone(identifier) : maskEmail(identifier);
  outbox(isPhone ? "sms" : "email", to, `otp.${purpose}`, isPhone ? "" : "Your UddoyktaHub verification code", renderTemplate("otp", { code: DEMO_OTP, minutes: 5 }).body);
  return { to, channel: isPhone ? ("sms" as const) : ("email" as const), expiresAt: Date.now() + 5 * 60_000 };
}

export async function verifyOtp(code: string) {
  await latency(350);
  return code.trim() === DEMO_OTP;
}

export function completeLogin(userId: string, mfa: boolean) {
  const st = useApp.getState();
  st.signIn(userId, { mfa });
  const u = st.users.find((x) => x.id === userId);
  if (u?.langPref) st.setLang(u.langPref);
  st.patch("users", userId, { lastActiveAt: new Date().toISOString() });
  audit("auth.login", "session", userId, { severity: mfa ? "notice" : "info", detail: mfa ? "with MFA (DEMO)" : undefined });
}

export async function registerAccount(input: { name: string; nameBn?: string; identifier: string; password: string; intent: "learn" | "sell" | "buy" | "institution"; district: string; lang: "en" | "bn"; details?: import("@/components/auth/intent").IntentDetails }) {
  await latency(600);
  const st = useApp.getState();
  if (findUser(input.identifier)) return { ok: false as const, error: "duplicate" as const };
  const isPhone = BD_PHONE.test(input.identifier.replace(/[\s-]/g, ""));
  const id = uid("u");
  const orgId = uid("o");
  const now = new Date().toISOString();
  const roles: RoleCode[] = input.intent === "learn" ? ["ENT", "BUY"] : input.intent === "sell" ? ["SEL", "ENT"] : input.intent === "buy" ? ["BUY"] : ["INS"];
  const user: User = {
    id,
    name: input.name,
    nameBn: input.nameBn || input.name,
    email: isPhone ? `${id}@demo.uddoyktahub.test` : input.identifier.trim().toLowerCase(),
    phone: isPhone ? normalizeBdPhone(input.identifier) : "01700000000",
    avatarHue: Math.floor(Math.random() * 360),
    district: input.district,
    headline: { en: "New member", bn: "নতুন সদস্য" },
    mfaEnabled: input.intent === "institution",
    status: "active",
    createdAt: now,
    lastActiveAt: now,
    persona: { en: "Registered in this browser (DEMO)", bn: "এই ব্রাউজারে নিবন্ধিত (ডেমো)" },
    pw: demoHash(input.password),
    langPref: input.lang,
    consents: [
      { doc: "terms", version: "v0.9-demo", at: now, source: "web/register" },
      { doc: "privacy", version: "v0.9-demo", at: now, source: "web/register" },
      ...(input.intent === "sell" ? [{ doc: "seller" as const, version: "v0.9-demo", at: now, source: "web/register" }] : []),
    ],
  };
  st.add("users", user);
  const d = input.details;
  const orgName = input.intent === "sell" && d?.shop.trim() ? d.shop.trim() : input.intent === "buy" && d?.company.trim() ? d.company.trim() : input.intent === "institution" && d?.orgName.trim() ? d.orgName.trim() : "";
  st.add("orgs", {
    id: orgId,
    name: orgName ? { en: orgName, bn: orgName } : { en: input.intent === "institution" ? `${input.name}'s institution` : `${input.name}'s workspace`, bn: input.intent === "institution" ? `${user.nameBn}-এর প্রতিষ্ঠান` : `${user.nameBn}-এর ওয়ার্কস্পেস` },
    type: input.intent === "institution" ? "institution" : input.intent === "buy" ? (d?.buyerType === "sme" ? "sme" : "corporate") : input.intent === "sell" && d?.sellAs === "business" ? "provider" : "personal",
    district: input.district,
    verified: "unverified",
    createdAt: now,
  });
  if (input.intent === "learn" && d) {
    // FR-ENT-001/002: sign-up answers seed the onboarding questionnaire as a draft.
    st.setDb({ entProfiles: [...st.entProfiles.filter((x) => x.id !== id), { id, skills: [], experience: "", interests: d.interests, availability: "part", stage: d.stage, pathways: d.pathways, step: 0, completed: false, updatedAt: now }] });
  }
  st.setDb({ memberships: [...st.memberships, { userId: id, orgId, roles }] });
  audit("account.register", "user", id, { detail: `intent=${input.intent}; consents captured (FR-IAM-009)${d ? `; signup details: ${JSON.stringify(input.intent === "learn" ? { stage: d.stage, pathways: d.pathways } : input.intent === "sell" ? { sellAs: d.sellAs, offer: d.offer, category: d.category, coverage: d.coverage } : input.intent === "buy" ? { type: d.buyerType, needs: d.needs } : { kind: d.orgKind, mode: d.mode, seats: d.seats })}` : ""}` });
  return { ok: true as const, user };
}
