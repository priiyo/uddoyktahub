"use client";
import { useEffect, useState } from "react";
import { useApp } from "@/store";
import type { RoleCode } from "@/data/types";

export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => {
    const done = () => setH(true);
    if (useApp.persist.hasHydrated()) done();
    const unsub = useApp.persist.onFinishHydration(done);
    return unsub;
  }, []);
  return h;
}

export function useSession() {
  const session = useApp((s) => s.session);
  const users = useApp((s) => s.users);
  const orgs = useApp((s) => s.orgs);
  const memberships = useApp((s) => s.memberships);
  const user = users.find((u) => u.id === session.userId) ?? null;
  const org = orgs.find((o) => o.id === session.orgId) ?? null;
  const myMemberships = memberships.filter((m) => m.userId === session.userId);
  const contexts = myMemberships.flatMap((m) => m.roles.map((r) => ({ orgId: m.orgId, role: r as RoleCode, org: orgs.find((o) => o.id === m.orgId)! })));
  return { session, user, org, role: session.role, contexts, memberships: myMemberships };
}

export function useUserName() {
  const users = useApp((s) => s.users);
  const lang = useApp((s) => s.lang);
  return (id?: string | null) => {
    if (!id) return "—";
    if (id === "SYSTEM") return lang === "bn" ? "সিস্টেম" : "System";
    const u = users.find((x) => x.id === id);
    return u ? (lang === "bn" ? u.nameBn : u.name) : id;
  };
}
export function useOrgName() {
  const orgs = useApp((s) => s.orgs);
  const lang = useApp((s) => s.lang);
  return (id?: string | null) => {
    const o = orgs.find((x) => x.id === id);
    return o ? (lang === "bn" ? o.name.bn : o.name.en) : "—";
  };
}
