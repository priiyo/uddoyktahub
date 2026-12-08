"use client";
import { useState } from "react";
import { Ban, Check, PencilLine, RotateCcw, UserCog, Users } from "lucide-react";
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
  const [orgView, setOrgView] = useState<string | null>(null);
  const openEdit = (userId: string, orgId?: string) => { const m = st.memberships.find((x) => x.userId === userId && (!orgId || x.orgId === orgId)); if (m) setEdit({ userId, orgId: m.orgId, roles: m.roles }); };
  const orig = edit ? st.memberships.find((m) => m.userId === edit.userId && m.orgId === edit.orgId)?.roles ?? [] : [];
  const added = edit ? edit.roles.filter((r) => !orig.includes(r)) : [];
  const removed = edit ? orig.filter((r) => !edit.roles.includes(r)) : [];
  const RoleChip = ({ r }: { r: RoleCode }) => <span className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold" style={{ background: `${ROLES[r].tone}14`, color: ROLES[r].tone }}>{L(ROLES[r].short)}</span>;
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
              { key: "r", header: tx("Roles", "ভূমিকা"), cell: (u) => u.id === me?.id ? <span className="flex flex-wrap gap-1">{rolesOf(u.id).map((r) => <RoleChip key={r} r={r} />)}</span> : <button onClick={(e) => { e.stopPropagation(); openEdit(u.id); }} title={tx("Edit roles", "ভূমিকা সম্পাদনা")} className="group flex flex-wrap items-center gap-1 rounded-lg border border-dashed border-transparent p-1 -m-1 hover:border-brand-300 hover:bg-brand-50/50">{rolesOf(u.id).map((r) => <RoleChip key={r} r={r} />)}<PencilLine className="h-3.5 w-3.5 text-brand-600 opacity-40 group-hover:opacity-100" /></button> },
              { key: "m", header: "MFA", cell: (u) => (u.mfaEnabled ? tx("On", "চালু") : tx("Off", "বন্ধ")), hideOnMobile: true },
              { key: "l", header: tx("Last active", "সর্বশেষ সক্রিয়"), cell: (u) => rel(u.lastActiveAt), sort: (u) => u.lastActiveAt, hideOnMobile: true },
              { key: "s", header: tx("Status", "অবস্থা"), cell: (u) => <StatusBadge status={u.status} /> },
              { key: "a", header: "", cell: (u) => (u.id === me?.id ? <span className="text-[11.5px] text-ink-400">{tx("you", "আপনি")}</span> : <span className="flex justify-end gap-1">
                <Button size="sm" variant="secondary" className="border-brand-300 bg-brand-50 text-brand-800 hover:bg-brand-100" onClick={() => openEdit(u.id)}><UserCog className="h-4 w-4" />{tx("Edit roles", "ভূমিকা সম্পাদনা")}</Button>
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
              { key: "a", header: "", cell: (o) => <span className="flex justify-end"><Button size="sm" variant="secondary" className="border-brand-300 bg-brand-50 text-brand-800 hover:bg-brand-100" onClick={() => setOrgView(o.id)}><UserCog className="h-4 w-4" />{tx("Members & roles", "সদস্য ও ভূমিকা")}</Button></span> },
            ]} />
        )}
      </div>
      <DecisionDialog open={!!act} onClose={() => setAct(null)} tone={act?.status === "suspended" ? "primary" : "danger"} title={act?.status === "suspended" ? tx(`Reactivate ${act?.name}?`, `${act?.nameBn} পুনরায় চালু?`) : tx(`Suspend ${act?.name ?? ""}?`, `${act?.nameBn ?? ""} স্থগিত?`)} description={act?.status === "suspended" ? undefined : tx("They are signed out and cannot sign in. Open orders stay visible to the other party.", "তিনি সাইন আউট হবেন ও সাইন ইন করতে পারবেন না। খোলা অর্ডার অপর পক্ষ দেখতে পাবে।")} confirm={act?.status === "suspended" ? tx("Reactivate", "পুনরায় চালু") : tx("Suspend", "স্থগিত")}
        onConfirm={(n) => { if (act) { setUserStatus(act.id, act.status === "suspended" ? "active" : "suspended", n); toast.success(tx("Saved", "সংরক্ষিত")); } setAct(null); }} />
      <Dialog open={!!edit} onOpenChange={(v) => !v && setEdit(null)} title={tx("Roles in organisation", "প্রতিষ্ঠানে ভূমিকা")} description={edit ? `${st.users.find((u) => u.id === edit.userId)?.name} · ${L(st.orgs.find((o) => o.id === edit.orgId)?.name ?? { en: edit.orgId, bn: edit.orgId })}` : undefined}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>{tx("Cancel", "বাতিল")}</Button><Button disabled={!edit?.roles.length} onClick={() => { if (edit) { setMembershipRoles(edit.userId, edit.orgId, edit.roles); toast.success(tx("Roles updated", "ভূমিকা হালনাগাদ")); } setEdit(null); }}>{tx("Save roles", "ভূমিকা সংরক্ষণ")}</Button></>}>
        {edit && <div className="space-y-3">
          {edit && st.memberships.filter((m) => m.userId === edit.userId).length > 1 && <select aria-label={tx("Organisation", "প্রতিষ্ঠান")} className="h-9 w-full rounded-md border border-line px-2 text-[13px]" value={edit.orgId} onChange={(e) => { const m = st.memberships.find((x) => x.userId === edit.userId && x.orgId === e.target.value)!; setEdit({ ...edit, orgId: m.orgId, roles: m.roles }); }}>{st.memberships.filter((m) => m.userId === edit.userId).map((m) => <option key={m.orgId} value={m.orgId}>{L(st.orgs.find((o) => o.id === m.orgId)?.name ?? { en: m.orgId, bn: m.orgId })}</option>)}</select>}
          {(["member", "staff"] as const).map((grp) => (
            <div key={grp}>
              <p className="mb-1.5 text-[11.5px] font-semibold tracking-wide text-ink-400 uppercase">{grp === "member" ? tx("Member roles", "সদস্য ভূমিকা") : tx("Staff roles", "স্টাফ ভূমিকা")}</p>
              <div className="grid grid-cols-2 gap-2">{(grp === "member" ? (["ENT", "TRN", "INS", "SME", "SEL", "BUY"] as RoleCode[]) : (["OPS", "FIN", "SUP", "ADM", "AUD"] as RoleCode[])).map((r) => {
                const on = edit.roles.includes(r);
                return (
                  <button key={r} type="button" aria-pressed={on} onClick={() => setEdit({ ...edit, roles: on ? edit.roles.filter((x) => x !== r) : [...edit.roles, r] })} className="flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all" style={on ? { borderColor: ROLES[r].tone, background: `${ROLES[r].tone}0d`, boxShadow: `0 0 0 1px ${ROLES[r].tone}` } : { borderColor: "#e3e7ea" }}>
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border" style={on ? { background: ROLES[r].tone, borderColor: ROLES[r].tone } : { borderColor: "#cfd5db" }}>{on && <Check className="h-3.5 w-3.5 text-white" />}</span>
                    <span className="min-w-0 text-[12.5px] leading-tight font-medium text-ink-900">{L(ROLES[r].name)}</span>
                  </button>
                );
              })}</div>
            </div>
          ))}
          {(added.length > 0 || removed.length > 0) && <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-ink-50 px-3 py-2 text-[12px]"><span className="font-semibold text-ink-700">{tx("Changes:", "পরিবর্তন:")}</span>{added.map((r) => <span key={r} className="rounded-md bg-success-50 px-1.5 py-0.5 font-semibold text-success-700">+ {L(ROLES[r].short)}</span>)}{removed.map((r) => <span key={r} className="rounded-md bg-danger-50 px-1.5 py-0.5 font-semibold text-danger-600">− {L(ROLES[r].short)}</span>)}<span className="ml-auto text-ink-400">{tx("Logged to audit", "অডিটে লেখা হবে")}</span></div>}
          <SimNotice>{tx("Which roles may be combined is not settled (permission matrix pending AP-08).", "কোন ভূমিকা একসাথে রাখা যাবে তা ঠিক হয়নি (অনুমতি ম্যাট্রিক্স AP-08-এর অপেক্ষায়)।")}</SimNotice>
        </div>}
      </Dialog>
      <Dialog open={!!orgView} onOpenChange={(v) => !v && setOrgView(null)} title={tx("Members and roles", "সদস্য ও ভূমিকা")} description={orgView ? L(st.orgs.find((o) => o.id === orgView)?.name ?? { en: orgView, bn: orgView }) : undefined}>
        {orgView && <ul className="divide-y divide-line">
          {st.memberships.filter((m) => m.orgId === orgView).map((m) => {
            const u = st.users.find((x) => x.id === m.userId);
            if (!u) return null;
            return (
              <li key={m.userId} className="flex flex-wrap items-center gap-3 py-2.5">
                <Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={32} />
                <div className="min-w-0 flex-1"><p className="text-[13.5px] font-medium text-ink-900">{L({ en: u.name, bn: u.nameBn })}</p><span className="mt-0.5 flex flex-wrap gap-1">{m.roles.map((r) => <RoleChip key={r} r={r} />)}</span></div>
                {u.id !== me?.id && <Button size="sm" variant="secondary" className="border-brand-300 bg-brand-50 text-brand-800" onClick={() => { setOrgView(null); openEdit(u.id, orgView); }}><PencilLine className="h-3.5 w-3.5" />{tx("Edit", "সম্পাদনা")}</Button>}
              </li>
            );
          })}
          {st.memberships.filter((m) => m.orgId === orgView).length === 0 && <li className="flex items-center gap-2 py-4 text-[13px] text-ink-500"><Users className="h-4 w-4" />{tx("No members yet.", "এখনো সদস্য নেই।")}</li>}
        </ul>}
      </Dialog>
    </div>
  );
}
