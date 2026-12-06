import { useApp } from "@/store";
import type { AuditEvent, Notification, OutboxMsg, RoleCode } from "@/data/types";
import { sleep, uid, type Bi } from "@/lib/utils";

/** Simulated network latency so loading states are visible. */
export const latency = (ms = 450) => sleep(ms + Math.random() * 250);

export function actor() {
  const s = useApp.getState().session;
  return { id: s.userId ?? "anonymous", role: (s.role ?? "VIS") as RoleCode, orgId: s.orgId ?? undefined };
}

/** Append-only audit trail (FR-ADM-005, FR-GOV-*) – simulated, stored in the browser. */
export function audit(action: string, entity: string, entityId: string, opts: { severity?: AuditEvent["severity"]; detail?: string } = {}) {
  const a = actor();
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
