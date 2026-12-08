/**
 * Server mode (backend plan step 4). After a real server sign-in, a module's records are loaded from the API into
 * the in-browser store and its actions are sent to the API first; ids of server records start with "srv_".
 * Persona/password sign-in never calls the API and keeps the DEMO data as before.
 */
import { useEffect } from "react";
import { useApp } from "@/store";
import type { Ticket, User } from "@/data/types";
import { apiActive, apiEnsureRole, apiGet, apiPost, apiSession } from "@/services/api";

export const isServerId = (id: string) => id.startsWith("srv_");
const raw = (id: string) => id.replace(/^srv_/, "");

/** Local id for a server user: the signed-in person maps to their own local account; others get a labelled stub. */
function localUser(serverId: string | null, name: string | null) {
  const st = useApp.getState();
  if (!serverId) return "SYSTEM";
  if (serverId === apiSession()?.userId) return st.session.userId ?? serverId;
  const id = `u_api_${serverId}`;
  if (!st.users.some((u) => u.id === id)) {
    const now = new Date().toISOString();
    const n = name ?? "Server user";
    const stub: User = { id, name: n, nameBn: n, email: `${id}@api.uddoyktahub.test`, phone: "", avatarHue: 160, district: "Dhaka", headline: { en: "Server account", bn: "সার্ভার অ্যাকাউন্ট" }, mfaEnabled: false, status: "active", createdAt: now, lastActiveAt: now, persona: { en: "Account on the DEMO server", bn: "ডেমো সার্ভারের অ্যাকাউন্ট" }, langPref: "bn" };
    st.add("users", stub);
  }
  return id;
}

// ---------- Support tickets (EP-125..127) ----------

type ApiTicket = {
  id: string;
  code: string;
  category: Ticket["category"];
  severity: "S1" | "S2" | "S3" | "S4";
  subject: string;
  description: string;
  status: "new" | "assigned" | "waiting" | "resolved" | "closed";
  requester: { id: string; name: string | null };
  assigneeId: string | null;
  slaDueAt: string;
  createdAt: string;
  comments: { authorId: string; author: string | null; body: string; internal: boolean; at: string }[];
};
const SEV_TO_PRI: Record<ApiTicket["severity"], Ticket["priority"]> = { S1: "urgent", S2: "high", S3: "normal", S4: "low" };
const PRI_TO_SEV: Record<Ticket["priority"], ApiTicket["severity"]> = { urgent: "S1", high: "S2", normal: "S3", low: "S4" };
const STATUS: Record<ApiTicket["status"], Ticket["status"]> = { new: "open", assigned: "open", waiting: "pending", resolved: "resolved", closed: "closed" };

function toTicket(t: ApiTicket): Ticket {
  const userId = localUser(t.requester.id, t.requester.name);
  return {
    id: `srv_${t.id}`,
    code: t.code,
    userId,
    subject: t.subject,
    category: t.category,
    priority: SEV_TO_PRI[t.severity],
    status: STATUS[t.status],
    createdAt: t.createdAt,
    slaDueAt: t.slaDueAt,
    assignee: t.assigneeId ? localUser(t.assigneeId, null) : undefined,
    messages: [{ at: t.createdAt, by: userId, text: t.description }, ...t.comments.map((c) => ({ at: c.at, by: localUser(c.authorId, c.author), text: c.body, internal: c.internal || undefined }))],
  };
}

export async function syncTickets() {
  if (!apiActive()) return;
  await apiEnsureRole(useApp.getState().session.role);
  const r = await apiGet<{ items: ApiTicket[] }>("/support/tickets");
  const st = useApp.getState();
  st.setDb({ tickets: [...r.items.map(toTicket), ...st.tickets.filter((t) => !isServerId(t.id))] });
}

export async function serverCreateTicket(t: { subject: string; category: Ticket["category"]; priority: Ticket["priority"]; text: string }) {
  const r = await apiPost<ApiTicket>("/support/tickets", { category: t.category, severity: PRI_TO_SEV[t.priority], subject: t.subject, description: t.text });
  await syncTickets();
  return toTicket(r);
}

export async function serverTicketAction(id: string, body: { action: string; note?: string; internal?: boolean }) {
  await apiEnsureRole(useApp.getState().session.role);
  await apiPost(`/support/tickets/${raw(id)}/actions`, body);
  await syncTickets();
}

/** Loads a module's server records when a page opens (no-op without a server session). */
export function useServerSync(sync: () => Promise<void>, deps: unknown[] = []) {
  useEffect(() => {
    void sync().catch(() => undefined);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}
