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
  // Match a phone only when the identifier IS a phone: an email has no digits, so it would otherwise "match"
  // every account without a phone (e.g. server accounts shown in the marketplace) and look like a duplicate.
  const phone = BD_PHONE.test(id.replace(/[\s-]/g, "")) ? normalizeBdPhone(id) : null;
  return useApp.getState().users.find((u) => u.email.toLowerCase() === id || (!!phone && u.phone === phone));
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

export type OtpPurpose = "login" | "register" | "reset" | "contact";
/** FR-IAM-002: each issued code expires after 5 minutes and works once. Kept in memory only (DEMO); a resend replaces the previous code. */
const issued: Partial<Record<OtpPurpose, { identifier: string; expiresAt: number; used: boolean }>> = {};
/** OTP validity comes from admin configuration (FR-IAM-002 expiring codes, FR-ADM-002 configurable parameters); 300 s if unset. */
export const otpTtlMs = () => (useApp.getState().config.otpTtlSec || 300) * 1000;

export async function sendOtp(identifier: string, purpose: OtpPurpose) {
  await latency(400);
  issued[purpose] = { identifier: identifier.trim().toLowerCase(), expiresAt: Date.now() + otpTtlMs(), used: false };
  const isPhone = BD_PHONE.test(identifier.replace(/[\s-]/g, ""));
  const to = isPhone ? maskPhone(identifier) : maskEmail(identifier);
  outbox(isPhone ? "sms" : "email", to, `otp.${purpose}`, isPhone ? "" : "Your UddoyktaHub verification code", renderTemplate("otp", { code: DEMO_OTP, minutes: 5 }).body);
  return { to, channel: isPhone ? ("sms" as const) : ("email" as const), expiresAt: issued[purpose]!.expiresAt };
}

/** Checks a one-time code. With a purpose, the code must have been issued for it, be unexpired and unused (single-use). Without one (authenticator MFA) only the value is checked. */
export async function checkOtp(code: string, purpose?: OtpPurpose): Promise<"ok" | "wrong" | "expired" | "used" | "missing"> {
  await latency(350);
  if (purpose) {
    const rec = issued[purpose];
    if (!rec) return "missing";
    if (rec.used) return "used";
    if (Date.now() > rec.expiresAt) return "expired";
    if (code.trim() !== DEMO_OTP) return "wrong";
    rec.used = true;
    return "ok";
  }
  return code.trim() === DEMO_OTP ? "ok" : "wrong";
}

/** Bilingual message for a failed code check. */
export function otpError(r: "wrong" | "expired" | "used" | "missing" | "ok", tx: (en: string, bn: string) => string) {
  return r === "expired" || r === "missing"
    ? tx("This code has expired. Send a new code.", "কোডের মেয়াদ শেষ। নতুন কোড পাঠান।")
    : r === "used"
      ? tx("This code was already used. Send a new code.", "কোডটি আগেই ব্যবহার হয়েছে। নতুন কোড পাঠান।")
      : tx("That code is not correct.", "কোডটি সঠিক নয়।");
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
  const roles: RoleCode[] = input.intent === "learn" ? ["ENT", "BUY"] : input.intent === "sell" ? ["SEL", "ENT"] : input.intent === "buy" ? (input.details?.buyerType === "sme" ? ["SME"] : ["BUY"]) : ["INS"];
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

/**
 * After a real API sign-in: the matching local profile (DEMO personas share phone numbers with the API seed), or a
 * new local profile mirroring the API account so the in-browser workspaces open. Roles come from the API.
 */
export function adoptApiUser(me: import("./api").ApiMe): User {
  const st = useApp.getState();
  const local = me.user.phoneNumber ? findUser(normalizeBdPhone(me.user.phoneNumber)) : undefined;
  if (local) return local;
  const id = `u_api_${me.user.id}`;
  const existing = st.users.find((u) => u.id === id);
  if (existing) {
    syncApiMemberships(existing.id, me);
    return existing;
  }
  const now = new Date().toISOString();
  const name = me.user.displayName.startsWith("+") ? maskPhone(me.user.phoneNumber ?? "") : me.user.displayName;
  const user: User = {
    id,
    name,
    nameBn: name,
    email: `${id}@api.uddoyktahub.test`,
    phone: normalizeBdPhone(me.user.phoneNumber ?? ""),
    avatarHue: Math.floor(Math.random() * 360),
    district: "Dhaka",
    headline: { en: "New member", bn: "নতুন সদস্য" },
    mfaEnabled: false,
    status: "active",
    createdAt: now,
    lastActiveAt: now,
    persona: { en: "Signed in through the API (DEMO server)", bn: "এপিআই দিয়ে সাইন ইন (ডেমো সার্ভার)" },
    langPref: me.user.preferredLocale,
  };
  st.add("users", user);
  syncApiMemberships(id, me);
  return user;
}

const API_ORG_TYPE: Record<string, import("@/data/types").Org["type"]> = { seller_business: "provider", corporate_buyer: "corporate", sme: "sme", institution: "institution", platform: "platform" };

/**
 * Mirrors a server account's roles into local workspaces: roles held in a server organization open that
 * organization (same name, so the API context switch finds it); roles without one use a personal workspace.
 * Only for accounts that exist on the server alone (DEMO personas keep their seeded workspaces).
 */
export function syncApiMemberships(userId: string, me: import("./api").ApiMe, orgTypes: Record<string, string> = {}) {
  const st = useApp.getState();
  if (!userId.startsWith("u_api_")) return;
  const now = new Date().toISOString();
  const name = st.users.find((u) => u.id === userId)?.name ?? "Member";
  const byOrg = new Map<string, RoleCode[]>();
  const orgs = [...st.orgs];
  for (const r of me.roles.length ? me.roles : [{ role: "ENT" as RoleCode, orgId: null, orgName: null, id: "" }]) {
    const orgId = r.orgId ? `o_api_org_${r.orgId}` : `o_api_${me.user.id}`;
    if (!orgs.some((o) => o.id === orgId)) {
      orgs.push(r.orgId
        ? { id: orgId, name: { en: r.orgName ?? "Organization", bn: r.orgName ?? "প্রতিষ্ঠান" }, type: API_ORG_TYPE[orgTypes[r.orgId] ?? ""] ?? (r.role === "SEL" ? "provider" : r.role === "BUY" ? "corporate" : "sme"), district: "Dhaka", verified: "unverified", createdAt: now }
        : { id: orgId, name: { en: `${name}'s workspace`, bn: `${name}-এর ওয়ার্কস্পেস` }, type: "personal", district: "Dhaka", verified: "unverified", createdAt: now });
    }
    byOrg.set(orgId, [...new Set([...(byOrg.get(orgId) ?? []), r.role])]);
  }
  st.setDb({
    orgs,
    memberships: [...st.memberships.filter((m) => m.userId !== userId), ...[...byOrg].map(([orgId, roles]) => ({ userId, orgId, roles }))],
  });
  // Open the workspace that matches the server's active role and organization.
  if (st.session.userId === userId && me.activeRole) {
    const orgId = me.activeOrgId ? `o_api_org_${me.activeOrgId}` : `o_api_${me.user.id}`;
    if (byOrg.get(orgId)?.includes(me.activeRole)) st.switchContext(orgId, me.activeRole);
  }
}
