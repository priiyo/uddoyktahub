import type { AuditEvent } from "@/data/types";

export type Alert = { id: string; rule: string; title: { en: string; bn: string }; actorId: string; count: number; at: string; severity: "warning" | "critical" };

/**
 * Suspicious-activity rules (DEMO). Only bulk exports have an SRS basis (FR-GOV-005);
 * the failed-login and privilege rules are blueprint suggestions and are labelled as such in the UI.
 */
export function detectAlerts(events: AuditEvent[]): Alert[] {
  const out: Alert[] = [];
  const day = 864e5;
  const now = Date.now();
  const recent = events.filter((e) => now - new Date(e.at).getTime() < 7 * day);
  const group = (pred: (e: AuditEvent) => boolean) => {
    const m = new Map<string, AuditEvent[]>();
    recent.filter(pred).forEach((e) => m.set(e.actorId, [...(m.get(e.actorId) ?? []), e]));
    return m;
  };
  group((e) => /export/.test(e.action)).forEach((list, actorId) => {
    if (list.length >= 2) out.push({ id: `al_exp_${actorId}`, rule: "FR-GOV-005", title: { en: `${list.length} data exports in 7 days`, bn: `৭ দিনে ${list.length}টি ডেটা রপ্তানি` }, actorId, count: list.length, at: list[0].at, severity: list.length >= 4 ? "critical" : "warning" });
  });
  recent.filter((e) => e.action === "auth.login.failed" && e.severity === "warning").forEach((e) => out.push({ id: `al_fail_${e.id}`, rule: "Blueprint suggestion", title: { en: "Repeated failed sign-ins (account locked)", bn: "বারবার ব্যর্থ সাইন-ইন (অ্যাকাউন্ট লক)" }, actorId: e.entityId, count: 5, at: e.at, severity: "warning" }));
  group((e) => e.action === "role.grant" || e.action === "membership.roles" || e.action === "org.member_roles").forEach((list, actorId) => {
    out.push({ id: `al_priv_${actorId}`, rule: "Blueprint suggestion", title: { en: `${list.length} privilege change(s)`, bn: `${list.length}টি সুবিধা পরিবর্তন` }, actorId, count: list.length, at: list[0].at, severity: "warning" });
  });
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
