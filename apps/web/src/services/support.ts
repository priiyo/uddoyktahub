import { useApp } from "@/store";
import { apiActive } from "@/services/api";
import { isServerId, serverCreateTicket, serverTicketAction } from "@/services/server-sync";
import { renderTemplate } from "@/services/templates";
import { actor, audit, latency, nextCode, notify, outbox, guard } from "./core";
import { uid } from "@/lib/utils";
import type { Ticket } from "@/data/types";

const now = () => new Date().toISOString();
const st = () => useApp.getState();
/** SLA targets in hours by priority: working assumption pending TBD-08. */
export const SLA_HOURS: Record<Ticket["priority"], number> = { urgent: 4, high: 8, normal: 24, low: 72 };

export async function createTicket(t: { subject: string; category: Ticket["category"]; priority: Ticket["priority"]; text: string; file?: string }) {
  if (apiActive()) return serverCreateTicket(t);
  await latency(400);
  const s = st();
  const me = actor().id;
  const code = nextCode("TCK-2026", s.tickets);
  const ticket: Ticket = { id: uid("tk"), code, userId: me, subject: t.subject, category: t.category, priority: t.priority, status: "open", createdAt: now(), slaDueAt: new Date(Date.now() + SLA_HOURS[t.priority] * 36e5).toISOString(), messages: [{ at: now(), by: me, text: t.text + (t.file ? `\n[attachment: ${t.file}]` : "") }] };
  s.add("tickets", ticket);
  audit("ticket.create", "ticket", code, { detail: t.category });
  s.memberships.filter((m) => m.roles.includes("SUP")).forEach((m) => notify(m.userId, { en: "New support ticket", bn: "নতুন সাপোর্ট টিকিট" }, { en: `${code} · ${t.subject}`, bn: `${code} · ${t.subject}` }, "system", "/app/support/console"));
  const u = s.users.find((x) => x.id === me);
  if (u) { const m = renderTemplate("ticket_received", { ticket: code }); outbox("email", u.email, "ticket_received", m.subject, m.body); }
  return ticket;
}

export function replyTicket(id: string, text: string, internal = false) {
  if (isServerId(id)) return void serverTicketAction(id, { action: "comment", note: text, internal });
  const s = st();
  const t = s.tickets.find((x) => x.id === id)!;
  const me = actor().id;
  const staff = me !== t.userId;
  s.patch("tickets", id, { messages: [...t.messages, { at: now(), by: me, text, internal: internal || undefined }], status: staff && !internal ? "pending" : t.userId === me ? "open" : t.status, assignee: staff ? t.assignee ?? me : t.assignee });
  if (staff && !internal) notify(t.userId, { en: "Support replied", bn: "সাপোর্ট উত্তর দিয়েছে" }, { en: t.code, bn: t.code }, "system", "/app/support");
  audit(internal ? "ticket.note" : "ticket.reply", "ticket", t.code);
}

export function setTicket(id: string, p: Partial<Pick<Ticket, "status" | "priority" | "assignee">>) {
  guard("ticket.update", { roles: ["SUP", "ADM"], entityId: id });
  if (isServerId(id)) return void serverSetTicket(id, p);
  const s = st();
  const t = s.tickets.find((x) => x.id === id)!;
  s.patch("tickets", id, p);
  if (p.status === "resolved") notify(t.userId, { en: "Ticket resolved", bn: "টিকিট সমাধান হয়েছে" }, { en: `${t.code}. Reply to reopen.`, bn: `${t.code}। আবার খুলতে উত্তর দিন।` }, "system", "/app/support");
  audit("ticket.update", "ticket", t.code, { detail: JSON.stringify(p) });
}

/** Server tickets: status and owner changes become ticket actions (EP-127); a higher priority is an escalation. */
async function serverSetTicket(id: string, p: Partial<Pick<Ticket, "status" | "priority" | "assignee">>) {
  const t = st().tickets.find((x) => x.id === id);
  if (p.assignee) return serverTicketAction(id, { action: "assign" });
  if (p.status === "resolved") return serverTicketAction(id, { action: "resolve", note: "Resolved by support" });
  if (p.status === "closed") return serverTicketAction(id, { action: "close" });
  if (p.status === "pending") return serverTicketAction(id, { action: "wait" });
  if (p.status === "open") return serverTicketAction(id, { action: t && ["resolved", "closed"].includes(t.status) ? "reopen" : "assign" });
  const rank = { low: 0, normal: 1, high: 2, urgent: 3 };
  if (p.priority && t && rank[p.priority] > rank[t.priority]) return serverTicketAction(id, { action: "escalate", note: `Priority raised to ${p.priority}` });
}
