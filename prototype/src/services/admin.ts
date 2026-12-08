import { useApp } from "@/store";
import { actor, audit, notify, guard } from "./core";
import { uid } from "@/lib/utils";
import type { Category, PlatformConfig, User } from "@/data/types";

const now = () => new Date().toISOString();
const st = () => useApp.getState();

/** X-07: suspend or reactivate a user. Admins cannot suspend themselves. */
export function setUserStatus(userId: string, status: User["status"], reason: string) {
  guard("user.status", { roles: ["ADM"], entityId: userId });
  if (userId === actor().id) throw new Error("self");
  st().patch("users", userId, { status });
  audit(status === "suspended" ? "user.suspend" : "user.reactivate", "user", userId, { detail: reason, severity: "warning" });
  if (status === "active") notify(userId, { en: "Your account is active again", bn: "আপনার অ্যাকাউন্ট আবার সক্রিয়" }, { en: reason, bn: reason }, "system");
}

export function setMembershipRoles(userId: string, orgId: string, roles: string[]) {
  guard("membership.roles", { roles: ["ADM"], entityId: userId });
  const s = st();
  s.setDb({ memberships: s.memberships.map((m) => (m.userId === userId && m.orgId === orgId ? { ...m, roles: roles as typeof m.roles } : m)) });
  audit("membership.roles", "user", userId, { detail: `${orgId}: ${roles.join(",")}`, severity: "warning" });
}

/** X-06: non-financial settings apply directly (audited). Commission goes through maker-checker in finance. */
export function updateConfig(p: Partial<Omit<PlatformConfig, "commissionPct" | "pendingFeeChange">>) {
  guard("config.update", { roles: ["ADM"] });
  const s = st();
  const before = Object.fromEntries(Object.keys(p).map((k) => [k, s.config[k as keyof PlatformConfig]]));
  s.setDb({ config: { ...s.config, ...p } });
  audit("config.update", "config", Object.keys(p).join(","), { detail: `${JSON.stringify(before)} → ${JSON.stringify(p)}`, severity: "warning" });
}

/** X-12: feature flags. Wallet/escrow is locked off because it is outside the MVP (BR-012, C-02). */
export function toggleFlag(key: string, enabled: boolean) {
  guard("flag.toggle", { roles: ["ADM"], entityId: key });
  const s = st();
  if (key === "wallet") throw new Error("locked");
  s.setDb({ flags: s.flags.map((f) => (f.key === key ? { ...f, enabled, changedAt: new Date().toISOString(), changedBy: actor().id } : f)) });
  audit("flag.toggle", "flag", key, { detail: enabled ? "on" : "off", severity: "warning" });
}

/** X-12: who a flag applies to: everyone, chosen roles, or chosen cohorts. */
export function setFlagAudience(key: string, audience: import("@/data/types").FlagAudience) {
  guard("flag.audience", { roles: ["ADM"], entityId: key });
  const s = st();
  if (key === "wallet") throw new Error("locked");
  s.setDb({ flags: s.flags.map((f) => (f.key === key ? { ...f, audience, scope: audience.mode === "all" ? "global" : "pilot", changedAt: new Date().toISOString(), changedBy: actor().id } : f)) });
  const who = audience.mode === "all" ? "everyone" : audience.mode === "roles" ? `roles: ${(audience.roles ?? []).join(", ") || "none"}` : `cohorts: ${(audience.cohorts ?? []).join(", ") || "none"}`;
  audit("flag.audience", "flag", key, { detail: who, severity: "warning" });
}

/** X-05: taxonomy. */
export function saveCategory(c: Partial<Category> & { id?: string }) {
  guard("category.save", { roles: ["ADM"] });
  const s = st();
  if (c.id && s.categories.some((x) => x.id === c.id)) { s.patch("categories", c.id, c); audit("category.update", "category", c.id); return; }
  const id = c.id ?? uid("cat");
  s.add("categories", { id, name: c.name ?? { en: "New category", bn: "নতুন ক্যাটাগরি" }, icon: c.icon ?? "Tag", active: c.active ?? true, listings: 0, parent: c.parent });
  audit("category.create", "category", id);
}

/** X-11: platform announcements shown in the app shell. */
export function addAnnouncement(title: { en: string; bn: string }, body: { en: string; bn: string }, audience: "all" | string) {
  guard("announcement.add", { roles: ["ADM"] });
  st().add("announcements", { id: uid("an"), title, body, audience: audience as "all", createdAt: now(), active: true });
  audit("announcement.create", "announcement", title.en);
}

/** D18 blueprint addition: replay a provider callback to show idempotency. The duplicate is logged and ignored. */
export function replayCallback(paymentId: string) {
  guard("psp.replay", { roles: ["ADM"], entityId: paymentId });
  const s = st();
  const p = s.payments.find((x) => x.id === paymentId)!;
  const last = p.callbacks[p.callbacks.length - 1];
  s.patch("payments", paymentId, { callbacks: [...p.callbacks, { at: now(), event: last?.event ?? "payment.succeeded", verified: true, duplicate: true }] });
  audit("psp.callback.duplicate_ignored", "payment", p.code, { detail: "Replay from integrations console (DEMO)", severity: "notice" });
}

/** D18: simulate an integration status change (DEMO). */
export function setServiceStatus(id: string, status: "operational" | "degraded" | "down") {
  guard("service.status", { roles: ["ADM"], entityId: id });
  const s = st();
  const svc = s.apiServices.find((x) => x.id === id)!;
  s.patch("apiServices", id, { status, errorRate: status === "operational" ? 0.4 : status === "degraded" ? 4.5 : 100, latencyMs: status === "down" ? 0 : status === "degraded" ? 2100 : 350 });
  audit("integration.status.simulated", "integration", svc.name, { detail: status, severity: status === "down" ? "critical" : "notice" });
}
