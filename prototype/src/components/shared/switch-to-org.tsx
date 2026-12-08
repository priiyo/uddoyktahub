"use client";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { audit } from "@/services/core";
import type { RoleCode } from "@/data/types";

/** On a record from another of the user's own organizations: offer to switch the active workspace (same idea as the Restricted page). */
export function SwitchToOrg({ orgId, roles }: { orgId?: string; roles: RoleCode[] }) {
  const { tx, L } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const m = st.memberships.find((x) => x.userId === user?.id && x.orgId === orgId && x.roles.some((r) => roles.includes(r)));
  const org = st.orgs.find((o) => o.id === orgId);
  if (!m || !org) return null;
  const role = m.roles.find((r) => roles.includes(r))!;
  return <Button size="sm" onClick={() => { useApp.setState({ session: { ...useApp.getState().session, orgId: org.id, role } }); audit("session.switch", "org", org.id); }}>{tx(`Switch to ${L(org.name)}`, `${L(org.name)}-এ যান`)}</Button>;
}
