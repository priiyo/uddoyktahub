import { useApp } from "@/store";
import type { AuditEvent, Notification, OutboxMsg, RoleCode } from "@/data/types";
import { sleep, uid, type Bi } from "@/lib/utils";

/** Simulated network latency so loading states are visible. */
export const latency = (ms = 450) => sleep(ms + Math.random() * 250);

export function actor() {
  const s = useApp.getState().session;
  return { id: s.userId ?? "anonymous", role: (s.role ?? "VIS") as RoleCode, orgId: s.orgId ?? undefined };
}

/**
 * Service-layer permission check (FR-IAM-007; audit phase 8). The UI already hides these actions, but a hidden button is not
 * authorization: the action itself refuses unless the active role is allowed AND is really held by the user in the active
 * organization (so a tampered session role is refused). Refusals are audited. FRONTEND SIMULATION ONLY: production needs the
 * same checks on the server.
 */
export class Forbidden extends Error {}
export function guard(action: string, opts: { roles?: RoleCode[]; ownerIds?: (string | undefined)[]; entityId?: string }) {
  const a = actor();
  const s = useApp.getState();
  const holds = s.memberships.some((m) => m.userId === a.id && m.orgId === a.orgId && m.roles.includes(a.role));
  const byRole = !!opts.roles?.includes(a.role) && holds;
  const byOwner = !!opts.ownerIds?.some((o) => o && o === a.id);
  if (byRole || byOwner) return;
  audit("access.denied", action, opts.entityId ?? "-", { severity: "warning", detail: `role ${a.role}${holds ? "" : " (not held)"}` });
  throw new Forbidden(`Not allowed: ${action}`);
}

/** Append-only audit trail (FR-ADM-005, FR-GOV-*) – simulated, stored in the browser. */
export function audit(action: string, entity: string, entityId: string, opts: { severity?: AuditEvent["severity"]; detail?: string; system?: boolean } = {}) {
  const a = opts.system ? { id: "SYSTEM", role: "SYSTEM" as const, orgId: undefined } : actor();
  useApp.getState().add("audit", {
    id: uid("ae"),
    at: new Date().toISOString(),
    actorId: a.id,
    role: a.role,
    action,
    entity,
    entityId,
    orgId: a.orgId,
    detail: opts.detail,
    ip: "127.0.0.• (DEMO)",
    severity: opts.severity ?? "info",
  });
}

export function notify(userId: string, title: Bi, body: Bi, kind: Notification["kind"], href?: string) {
  useApp.getState().add("notifications", { id: uid("n"), userId, title, body, kind, href, read: false, createdAt: new Date().toISOString() });
}

/** Email/SMS are never sent. They are written to a simulated outbox that admins can inspect (SIM-13). */
export function outbox(channel: OutboxMsg["channel"], to: string, template: string, subject: string, body: string) {
  const id = uid("ob");
  useApp.getState().add("outbox", { id, channel, to, template, subject, body: body + " (DEMO – not sent)", createdAt: new Date().toISOString(), status: "queued" });
  setTimeout(() => useApp.getState().patch("outbox", id, { status: channel === "sms" && Math.random() < 0.08 ? "failed" : "delivered" }), 1800);
}

export function nextCode(prefix: string, list: { code: string }[]) {
  const nums = list.map((x) => Number(x.code.split("-").pop())).filter((n) => !Number.isNaN(n));
  const n = (nums.length ? Math.max(...nums) : 0) + 1;
  const withYear = /-\d{4}$/.test(prefix) ? prefix : `${prefix}-${new Date().getFullYear()}`;
  return `${withYear}-${String(n).padStart(4, "0")}`;
}
