import { useApp } from "@/store";
import { renderTemplate } from "@/services/templates";
import { audit, notify, outbox } from "./core";
import { findUser } from "./auth";
import { normalizeBdPhone, uid } from "@/lib/utils";
import type { Org, OrgInvite, RoleCode, User } from "@/data/types";

/** FR-ORG-003: invitations are stored on the organization; the invitee must accept before a membership exists. */
const norm = (c: string) => (c.includes("@") ? c.trim().toLowerCase() : normalizeBdPhone(c));
export const inviteMatches = (i: OrgInvite, u: User) => norm(i.contact) === u.email.toLowerCase() || norm(i.contact) === u.phone;

export function inviteMember(org: Org, contact: string, roles: RoleCode[]): { ok: true } | { ok: false; error: "member" | "pending" } {
  const st = useApp.getState();
  const c = norm(contact);
  const existing = findUser(c);
  if (existing && st.memberships.some((m) => m.orgId === org.id && m.userId === existing.id)) return { ok: false, error: "member" };
  if ((org.invites ?? []).some((i) => i.status === "invited" && norm(i.contact) === c)) return { ok: false, error: "pending" };
  const inv: OrgInvite = { id: uid("inv"), contact: c, roles, by: st.session.userId ?? "", at: new Date().toISOString(), status: "invited" };
  st.patch("orgs", org.id, { invites: [inv, ...(org.invites ?? [])] });
  const m = renderTemplate("org_invite", { org: org.name.en, roles: roles.join(", ") });
  outbox(c.includes("@") ? "email" : "sms", c, "org_invite", m.subject, m.body);
  if (existing) notify(existing.id, { en: `Invitation to join ${org.name.en}`, bn: `${org.name.bn}-এ যোগদানের আমন্ত্রণ` }, { en: "Open your account to accept or decline.", bn: "গ্রহণ বা প্রত্যাখ্যান করতে অ্যাকাউন্ট খুলুন।" }, "system", "/app/account");
  audit("org.member_invite", "org", org.id, { detail: `${roles.join(",")} invited` });
  return { ok: true };
}

export function setInviteStatus(orgId: string, inviteId: string, status: OrgInvite["status"]) {
  const st = useApp.getState();
  const org = st.orgs.find((o) => o.id === orgId);
  if (!org) return;
  st.patch("orgs", orgId, { invites: (org.invites ?? []).map((i) => (i.id === inviteId ? { ...i, status, decidedAt: new Date().toISOString() } : i)) });
}

export function cancelInvite(orgId: string, inviteId: string) {
  setInviteStatus(orgId, inviteId, "cancelled");
  audit("org.member_invite_cancel", "org", orgId, { detail: inviteId });
}

/** Invitations waiting for this user's answer. */
export function myInvites(u: User) {
  return useApp.getState().orgs.flatMap((o) => (o.invites ?? []).filter((i) => i.status === "invited" && inviteMatches(i, u)).map((i) => ({ org: o, invite: i })));
}

export function answerInvite(u: User, orgId: string, inviteId: string, accept: boolean) {
  const st = useApp.getState();
  const org = st.orgs.find((o) => o.id === orgId);
  const inv = org?.invites?.find((i) => i.id === inviteId);
  if (!org || !inv || inv.status !== "invited" || !inviteMatches(inv, u)) return false;
  setInviteStatus(orgId, inviteId, accept ? "accepted" : "declined");
  if (accept && !st.memberships.some((m) => m.orgId === orgId && m.userId === u.id)) st.setDb({ memberships: [...useApp.getState().memberships, { userId: u.id, orgId, roles: inv.roles }] });
  if (inv.by) notify(inv.by, { en: `${u.name} ${accept ? "accepted" : "declined"} your invitation`, bn: `${u.nameBn} আপনার আমন্ত্রণ ${accept ? "গ্রহণ" : "প্রত্যাখ্যান"} করেছেন` }, { en: org.name.en, bn: org.name.bn }, "system", "/app/org/members");
  audit(accept ? "org.member_invite_accept" : "org.member_invite_decline", "org", orgId, { detail: inv.roles.join(",") });
  return true;
}
