"use client";
import { useState } from "react";
import { UserPlus } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { EntHero } from "@/components/ent/kit";
import { DataTable } from "@/components/shared/data-table";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { cancelInvite, inviteMember } from "@/services/org";
import { ROLES } from "@/lib/rbac";
import { maskEmail } from "@/lib/utils";
import type { Membership, RoleCode } from "@/data/types";

const ORG_ROLES: RoleCode[] = ["INS", "TRN", "ENT", "BUY", "SME", "SEL"];

/** O-02 Members & roles in an organization (FR-ORG-003, FR-IAM-005). Role assignment rules are PROPOSED pending AP-08. */
export default function OrgMembers() {
  const { tx, L } = useI18n();
  const { org, user, role } = useSession();
  const st = useApp();
  const [inv, setInv] = useState(false);
  const [edit, setEdit] = useState<Membership | null>(null);
  const [email, setEmail] = useState("");
  const [roles, setRoles] = useState<RoleCode[]>(["ENT"]);
  const [unit, setUnit] = useState("");
  const [err, setErr] = useState<string | false>(false);
  if (!org) return null;
  const rows = st.memberships.filter((m) => m.orgId === org.id).map((m) => ({ ...m, id: `${m.userId}|${m.orgId}` }));
  const admin = role === "INS" || role === "SME" || role === "BUY" || role === "ADM";
  function invite() {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) && !/^(?:\+?88)?01[3-9]\d{8}$/.test(email.replace(/[\s-]/g, ""))) return setErr(tx("Enter an email address or BD mobile number", "ইমেইল বা বাংলাদেশি মোবাইল নম্বর দিন"));
    if (!roles.length) return setErr(tx("Pick at least one role", "অন্তত একটি ভূমিকা বাছুন"));
    const r = inviteMember(org!, email.trim(), roles);
    if (!r.ok) return setErr(r.error === "member" ? tx("This person is already a member", "ইনি আগেই সদস্য") : tx("An invitation to this contact is already pending", "এই ঠিকানায় একটি আমন্ত্রণ আগেই অপেক্ষমাণ"));
    toast.success(tx("Invitation sent", "আমন্ত্রণ পাঠানো হয়েছে"), tx("Listed below as Invited until they accept. Simulated message, not sent.", "গ্রহণ না করা পর্যন্ত নিচে 'আমন্ত্রিত' হিসেবে থাকবে। সিমুলেটেড বার্তা, পাঠানো হয়নি।"), true);
    setInv(false); setEmail(""); setErr(false);
  }
  function saveRoles() {
    if (!edit) return;
    if (!roles.length) return toast.error(tx("Pick at least one role", "অন্তত একটি ভূমিকা বাছুন"), tx("To take away all access, remove the member instead.", "সব প্রবেশাধিকার সরাতে সদস্যকে সরিয়ে দিন।"));
    if (edit.userId === user?.id && role && edit.roles.includes(role) && !roles.includes(role)) return toast.error(tx("You can't remove your own current role", "নিজের বর্তমান ভূমিকা সরানো যাবে না"), tx("Ask another admin to change it.", "অন্য একজন অ্যাডমিনকে বলুন।"));
    st.setDb({ memberships: st.memberships.map((m) => (m.userId === edit.userId && m.orgId === edit.orgId ? { ...m, roles, unit: unit || undefined } : m)) });
    audit("org.member_roles", "membership", `${edit.userId}@${edit.orgId}`, { detail: roles.join(","), severity: "notice" });
    toast.success(tx("Roles updated", "ভূমিকা হালনাগাদ"));
    setEdit(null);
  }
  function removeMember(m: Membership) {
    if (m.userId === user?.id) return toast.error(tx("You can't remove yourself", "নিজেকে সরানো যাবে না"));
    st.setDb({ memberships: st.memberships.filter((x) => !(x.userId === m.userId && x.orgId === m.orgId)) });
    audit("org.member_remove", "membership", `${m.userId}@${m.orgId}`, { severity: "notice" });
    toast.info(tx("Member removed", "সদস্য সরানো হয়েছে"));
    setEdit(null);
  }
  return (
    <div>
      <EntHero
        eyebrow={tx("Members & roles", "সদস্য ও ভূমিকা")}
        title={L(org.name)}
        sub={tx(`${rows.length} member${rows.length === 1 ? "" : "s"}. One account can hold several roles.`, `${rows.length} জন সদস্য। এক অ্যাকাউন্টে একাধিক ভূমিকা থাকতে পারে।`)}
        actions={admin && <Button variant="lime" onClick={() => { setRoles(["ENT"]); setInv(true); }}><UserPlus className="h-4 w-4" />{tx("Invite member", "সদস্য আমন্ত্রণ")}</Button>}
        art={
          <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-end">
            {rows.slice(0, 8).map((m, i) => { const u = st.users.find((x) => x.id === m.userId); return (
              <span key={m.id} className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] py-1 pr-3 pl-1 text-[12px] text-white/80" style={{ animation: `page-in .5s ${0.1 + i * 0.06}s both` }}>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-lime-300 text-[10.5px] font-semibold text-night-900">{(u?.name ?? "?").split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>{u?.name.split(" ")[0]} · {m.roles.join("/")}
              </span>); })}
          </div>
        }
      />
      <SimNotice tone="info" className="mb-4">{tx("Which roles an organization admin may assign is a PROPOSED rule (pending AP-08), not an approved permission.", "প্রতিষ্ঠান অ্যাডমিন কোন ভূমিকা দিতে পারবেন তা প্রস্তাবিত নিয়ম (AP-08 বাকি), অনুমোদিত অনুমতি নয়।")}</SimNotice>
      <DataTable rows={rows} search={(m) => st.users.find((u) => u.id === m.userId)?.name ?? ""} onRowClick={admin ? (m) => { setEdit(m); setRoles(m.roles); setUnit(m.unit ?? ""); } : undefined}
        filters={[{ key: "r", label: tx("Role", "ভূমিকা"), options: ORG_ROLES.map((r) => ({ value: r, label: L(ROLES[r].name) })), test: (m, v) => m.roles.includes(v as RoleCode) }]}
        columns={[
          { key: "n", header: tx("Member", "সদস্য"), cell: (m) => { const u = st.users.find((x) => x.id === m.userId)!; return <span className="flex items-center gap-2"><Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={28} /><span>{L({ en: u.name, bn: u.nameBn })}<span className="block text-[11.5px] text-ink-400">{maskEmail(u.email)}</span></span></span>; } },
          { key: "r", header: tx("Roles", "ভূমিকা"), cell: (m) => <span className="flex flex-wrap gap-1">{m.roles.map((r) => <Badge key={r} tone="neutral">{L(ROLES[r].name)}</Badge>)}</span> },
          { key: "u", header: tx("Unit", "ইউনিট"), cell: (m) => m.unit ?? "—", hideOnMobile: true },
          { key: "s", header: tx("Status", "অবস্থা"), cell: (m) => st.users.find((u) => u.id === m.userId)?.status, hideOnMobile: true },
        ]} />
      {(org.invites ?? []).some((i) => i.status === "invited") && (
        <div className="mt-5 rounded-2xl border border-line bg-surface p-4">
          <p className="mb-2 text-[13.5px] font-semibold text-ink-900">{tx("Pending invitations", "অপেক্ষমাণ আমন্ত্রণ")}</p>
          <ul className="divide-y divide-line">
            {(org.invites ?? []).filter((i) => i.status === "invited").map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-2 py-2 text-[13px]">
                <span className="min-w-0 flex-1 truncate">{i.contact.includes("@") ? maskEmail(i.contact) : i.contact}</span>
                <span className="flex flex-wrap gap-1">{i.roles.map((r) => <Badge key={r} tone="neutral">{L(ROLES[r].short)}</Badge>)}</span>
                <Badge tone="warning">{tx("Invited", "আমন্ত্রিত")}</Badge>
                {admin && <Button size="sm" variant="ghost" onClick={() => { cancelInvite(org.id, i.id); toast.info(tx("Invitation cancelled", "আমন্ত্রণ বাতিল")); }}>{tx("Cancel", "বাতিল")}</Button>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <Dialog open={inv} onOpenChange={setInv} title={tx("Invite member", "সদস্য আমন্ত্রণ")} footer={<Button onClick={invite}>{tx("Send invitation", "আমন্ত্রণ পাঠান")}</Button>}>
        <div className="space-y-4">
          <Field label={tx("Email or mobile", "ইমেইল বা মোবাইল")} error={err}><Input value={email} onChange={(e) => { setEmail(e.target.value); setErr(false); }} /></Field>
          <Field label={tx("Roles", "ভূমিকা")}><div className="grid grid-cols-2 gap-2">{ORG_ROLES.map((r) => <Checkbox key={r} checked={roles.includes(r)} onChange={(v) => setRoles(v ? [...roles, r] : roles.filter((x) => x !== r))} label={L(ROLES[r].name)} />)}</div></Field>
        </div>
      </Dialog>
      <Dialog open={!!edit} onOpenChange={(v) => !v && setEdit(null)} title={tx("Edit member", "সদস্য সম্পাদনা")} footer={<><Button variant="danger-ghost" onClick={() => edit && removeMember(edit)}>{tx("Remove from organization", "প্রতিষ্ঠান থেকে সরান")}</Button><Button onClick={saveRoles}>{tx("Save", "সংরক্ষণ")}</Button></>}>
        <div className="space-y-4">
          <Field label={tx("Roles", "ভূমিকা")}><div className="grid grid-cols-2 gap-2">{ORG_ROLES.map((r) => <Checkbox key={r} checked={roles.includes(r)} onChange={(v) => setRoles(v ? [...roles, r] : roles.filter((x) => x !== r))} label={L(ROLES[r].name)} />)}</div></Field>
          <Field label={tx("Unit", "ইউনিট")}><Select value={unit} onChange={(e) => setUnit(e.target.value)}><option value="">—</option>{(org.units ?? []).map((u) => <option key={u}>{u}</option>)}</Select></Field>
        </div>
      </Dialog>
    </div>
  );
}
