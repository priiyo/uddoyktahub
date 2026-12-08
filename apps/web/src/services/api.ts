/**
 * Real backend (apps/api) for sign-in. Enabled when the site is built with API_ORIGIN set: next.config.ts then
 * proxies /api/v1/* to the API, so the session cookie stays first-party on this site. Without it (local demo,
 * Docker, e2e) the in-browser demo sign-in is used. Everything else in the app still uses the in-browser DEMO data.
 */
import type { RoleCode } from "@/data/types";

export const API_ENABLED = process.env.NEXT_PUBLIC_API_ENABLED === "1";
const BASE = "/api/v1";
const KEY = "uddoyktahub-api-session";

export type ApiRole = { id: string; role: RoleCode; orgId: string | null; orgName: string | null };
export type ApiMe = {
  user: { id: string; displayName: string; phoneNumber: string | null; preferredLocale: "bn" | "en"; status: string };
  roles: ApiRole[];
  activeRole: RoleCode | null;
  activeOrgId: string | null;
  permissions: { capability: string; scope: string }[];
};
export type ApiError = { status: number; detail: string };

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(BASE + path, {
    method: init?.method ?? (init?.body ? "POST" : "GET"),
    credentials: "same-origin",
    headers: init?.body ? { "content-type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw { status: res.status, detail: (data as { detail?: string }).detail ?? res.statusText } satisfies ApiError;
  return data as T;
}

export const apiSendOtp = (phoneNumber: string) =>
  call<{ phoneNumber: string; expiresInSeconds: number; retryAfterSeconds: number; demoCode?: string }>("/auth/otp/send", { body: { phoneNumber } });

export const apiVerifyOtp = (body: { phoneNumber: string; code: string; acceptTerms?: boolean; acceptPrivacy?: boolean; displayName?: string; preferredLocale?: "bn" | "en" }) =>
  call<{ isNewUser: boolean; me: ApiMe }>("/auth/otp/verify", { body });

export const apiMe = () => call<ApiMe>("/me");
export const apiHealth = () => call<{ status: string; checks: { database: string } }>("/health");

/** Remembers that this browser holds a real API session (the cookie itself is httpOnly). */
export function rememberApiSession(me: ApiMe) {
  localStorage.setItem(KEY, JSON.stringify({ userId: me.user.id, roles: me.roles }));
}
export function apiSession(): { userId: string; roles: ApiRole[] } | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

/** Ends the real API session too, if there is one. Never blocks the local sign-out. */
export function apiLogout() {
  if (!apiSession()) return;
  localStorage.removeItem(KEY);
  void call("/auth/logout", { method: "POST", body: {} }).catch(() => undefined);
}

/** Mirrors a role/workspace switch to the API (FR-IAM-008): same role, and the same organization when the names match. */
export function apiSwitchRole(role: RoleCode, orgName?: string) {
  const s = apiSession();
  if (!s) return;
  const match = s.roles.find((r) => r.role === role && (!orgName || r.orgName === orgName)) ?? s.roles.find((r) => r.role === role);
  if (!match) return;
  void call("/me/context", { body: { role, orgId: match.orgId } }).catch(() => undefined);
}
