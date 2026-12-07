"use client";
import { useState } from "react";
import { Ban, RotateCcw } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Tabs } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/form";
import { DecisionDialog } from "@/components/shared/decision-dialog";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { ROLES } from "@/lib/rbac";
import { setMembershipRoles, setUserStatus } from "@/services/admin";
import type { RoleCode, User } from "@/data/types";

/** X-07 Users and organisations: search, suspend/reactivate, role assignment per organisation (FR-IAM-011, FR-IAM-007/008, FR-ORG-003). */
export default function AdminUsers() {
  const { tx, L, rel } = useI18n();
  const { user: me } = useSession();
  const st = useApp();
  const [tab, setTab] = useState<"users" | "orgs">("users");
  const [act, setAct] = useState<User | null>(null);
  const [edit, setEdit] = useState<{ userId: string; orgId: string; roles: RoleCode[] } | null>(null);
  const rolesOf = (id: string) => Array.from(new Set(st.memberships.filter((m) => m.userId === id).flatMap((m) => m.roles)));
  return (
    <div>
      <PageHeader title={tx("Users and organisations", "ব্যবহারকারী ও প্রতিষ্ঠান")} subtitle={tx("Every change here is written to the audit log.", "এখানে প্রতিটি পরিবর্তন অডিট লগে লেখা হয়।")} />
      <Tabs id="au" value={tab} onChange={setTab} tabs={[{ value: "users", label: tx("Users", "ব্যবহারকারী"), count: st.users.length }, { value: "orgs", label: tx("Organisations", "প্রতিষ্ঠান"), count: st.orgs.length }]} />
      <div className="mt-4">
        {tab === "users" ? (
          <DataTable rows={st.users} search={(u) => `${u.name} ${u.nameBn} ${u.email} ${u.district}`} exportName="users" pageSize={12}
            filters={[{ key: "r", label: tx("Role", "ভূমিকা"), options: (Object.keys(ROLES) as RoleCode[]).filter((r) => r !== "VIS").map((r) => ({ value: r, label: L(ROLES[r].short) })), test: (u, v) => rolesOf(u.id).includes(v as RoleCode) }, { key: "s", label: tx("Status", "অবস্থা"), options: ["active", "pending", "suspended"].map((v) => ({ value: v, label: v })), test: (u, v) => u.status === v }]}
            columns={[
              { key: "n", header: tx("Person", "ব্যক্তি"), cell: (u) => <span className="flex items-center gap-2.5"><Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={28} /><span><b className="block font-medium text-ink-900">{L({ en: u.name, bn: u.nameBn })}</b><span className="text-[11.5px] text-ink-400">{u.email}</span></span></span>, sort: (u) => u.name },
              { key: "r", header: tx("Roles", "ভূমিকা"), cell: (u) => <span className="flex flex-wrap gap-1">{rolesOf(u.id).map((r) => <span key={r} className="rounded bg-ink-100 px-1.5 py-0.5 text-[11px] font-medium text-ink-700">{L(ROLES[r].short)}</span>)}</span> },
              { key: "m", header: "MFA", cell: (u) => (u.mfaEnabled ? tx("On", "চালু") : tx("Off", "বন্ধ")), hideOnMobile: true },
              { key: "l", header: tx("Last active", "সর্বশেষ সক্রিয়"), cell: (u) => rel(u.lastActiveAt), sort: (u) => u.lastActiveAt, hideOnMobile: true },
              { key: "s", header: tx("Status", "অবস্থা"), cell: (u) => <StatusBadge status={u.status} /> },
              { key: "a", header: "", cell: (u) => (u.id === me?.id ? <span className="text-[11.5px] text-ink-400">{tx("you", "আপনি")}</span> : <span className="flex justify-end gap-1">
                <Button size="sm" variant="ghost" onClick={() => { const m = st.memberships.find((x) => x.userId === u.id); if (m) setEdit({ userId: u.id, orgId: m.orgId, roles: m.roles }); }}>{tx("Roles", "ভূমিকা")}</Button>
                {u.status === "suspended" ? <Button size="sm" variant="ghost" onClick={() => setAct(u)}><RotateCcw className="h-4 w-4" />{tx("Reactivate", "পুনরায় চালু")}</Button> : <Button size="sm" variant="ghost" className="text-danger-600" onClick={() => setAct(u)}><Ban className="h-4 w-4" />{tx("Suspend", "স্থগিত")}</Button>}
              </span>) },
            ]} />
        ) : (
          <DataTable rows={st.orgs} search={(o) => `${o.name.en} ${o.name.bn} ${o.district}`} exportName="organisations"
            columns={[
              { key: "n", header: tx("Organisation", "প্রতিষ্ঠান"), cell: (o) => <b className="font-medium text-ink-900">{L(o.name)}</b>, sort: (o) => o.name.en },
              { key: "t", header: tx("Type", "ধরন"), cell: (o) => o.type },
              { key: "d", header: tx("District", "জেলা"), cell: (o) => o.district, hideOnMobile: true },
              { key: "m", header: tx("Members", "সদস্য"), cell: (o) => st.memberships.filter((m) => m.orgId === o.id).length, hideOnMobile: true },
              { key: "v", header: tx("Verification", "যাচাই"), cell: (o) => <StatusBadge status={o.verified} /> },
            ]} />
        )}
      </div>
      <DecisionDialog open={!!act} onClose={() => setAct(null)} tone={act?.status === "suspended" ? "primary" : "danger"} title={act?.status === "suspended" ? tx(`Reactivate ${act?.name}?`, `${act?.nameBn} পুনরায় চালু?`) : tx(`Suspend ${act?.name ?? ""}?`, `${act?.nameBn ?? ""} স্থগিত?`)} description={act?.status === "suspended" ? undefined : tx("They are signed out and cannot sign in. Open orders stay visible to the other party.", "তিনি সাইন আউট হবেন ও সাইন ইন করতে পারবেন না। খোলা অর্ডার অপর পক্ষ দেখতে পাবে।")} confirm={act?.status === "suspended" ? tx("Reactivate", "পুনরায় চালু") : tx("Suspend", "স্থগিত")}
        onConfirm={(n) => { if (act) { setUserStatus(act.id, act.status === "suspended" ? "active" : "suspended", n); toast.success(tx("Saved", "সংরক্ষিত")); } setAct(null); }} />
      <Dialog open={!!edit} onOpenChange={(v) => !v && setEdit(null)} title={tx("Roles in organisation", "প্রতিষ্ঠানে ভূমিকা")} description={edit ? `${st.users.find((u) => u.id === edit.userId)?.name} · ${L(st.orgs.find((o) => o.id === edit.orgId)?.name ?? { en: edit.orgId, bn: edit.orgId })}` : undefined}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>{tx("Cancel", "বাতিল")}</Button><Button disabled={!edit?.roles.length} onClick={() => { if (edit) { setMembershipRoles(edit.userId, edit.orgId, edit.roles); toast.success(tx("Roles updated", "ভূমিকা হালনাগাদ")); } setEdit(null); }}>{tx("Save roles", "ভূমিকা সংরক্ষণ")}</Button></>}>
        {edit && <div className="space-y-3">
          {edit && st.memberships.filter((m) => m.userId === edit.userId).length > 1 && <select aria-label={tx("Organisation", "প্রতিষ্ঠান")} className="h-9 w-full rounded-md border border-line px-2 text-[13px]" value={edit.orgId} onChange={(e) => { const m = st.memberships.find((x) => x.userId === edit.userId && x.orgId === e.target.value)!; setEdit({ ...edit, orgId: m.orgId, roles: m.roles }); }}>{st.memberships.filter((m) => m.userId === edit.userId).map((m) => <option key={m.orgId} value={m.orgId}>{L(st.orgs.find((o) => o.id === m.orgId)?.name ?? { en: m.orgId, bn: m.orgId })}</option>)}</select>}
          <div className="grid grid-cols-2 gap-2">{(Object.keys(ROLES) as RoleCode[]).filter((r) => r !== "VIS").map((r) => <Checkbox key={r} checked={edit.roles.includes(r)} onChange={(v) => setEdit({ ...edit, roles: v ? [...edit.roles, r] : edit.roles.filter((x) => x !== r) })} label={L(ROLES[r].name)} />)}</div>
          <SimNotice>{tx("Which roles may be combined is not settled (permission matrix pending AP-08).", "কোন ভূমিকা একসাথে রাখা যাবে তা ঠিক হয়নি (অনুমতি ম্যাট্রিক্স AP-08-এর অপেক্ষায়)।")}</SimNotice>
        </div>}
      </Dialog>
    </div>
  );
}
