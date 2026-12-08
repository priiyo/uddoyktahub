"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Network, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/empty";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";

/** O-03 Organizational units (FR-ORG-003). */
export default function OrgUnits() {
  const { tx, L, num } = useI18n();
  const { org, role } = useSession();
  const st = useApp();
  const [name, setName] = useState("");
  if (!org) return null;
  const units = org.units ?? [];
  const can = role !== "AUD";
  function add(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (n.length < 2) return toast.error(tx("Enter a unit name (2+ characters)", "ইউনিটের নাম দিন (২+ অক্ষর)"));
    if (units.includes(n)) return toast.error(tx("That unit already exists", "এই ইউনিট আগে থেকেই আছে"));
    st.patch("orgs", org!.id, { units: [...units, n] });
    audit("org.unit_add", "org", org!.id, { detail: n });
    setName("");
  }
  function del(u: string) {
    if (st.memberships.some((m) => m.orgId === org!.id && m.unit === u)) return toast.error(tx("Move members out of this unit first", "আগে এই ইউনিট থেকে সদস্যদের সরান"));
    st.patch("orgs", org!.id, { units: units.filter((x) => x !== u) });
    audit("org.unit_remove", "org", org!.id, { detail: u });
  }
  return (
    <div>
      <PageHeader title={tx("Units", "ইউনিট")} subtitle={tx("Departments, faculties or regional offices inside your organization.", "প্রতিষ্ঠানের ভেতরের বিভাগ, অনুষদ বা আঞ্চলিক অফিস।")} />
      {can && <form onSubmit={add} className="mb-4 flex max-w-md gap-2"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={tx("New unit name", "নতুন ইউনিটের নাম")} aria-label={tx("New unit name", "নতুন ইউনিটের নাম")} /><Button type="submit"><Plus className="h-4 w-4" />{tx("Add", "যোগ")}</Button></form>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence initial={false}>
          {units.map((u) => {
            const n = st.memberships.filter((m) => m.orgId === org.id && m.unit === u).length;
            return (
              <motion.div key={u} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}>
                <Card className="flex items-center gap-3 p-4"><span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-50 text-brand-700"><Network className="h-4 w-4" /></span><div className="flex-1"><p className="font-medium text-ink-900">{u}</p><p className="text-[12px] text-ink-500">{tx(`${n} members`, `${num(n)} জন সদস্য`)}</p></div>{can && <Button size="icon-sm" variant="danger-ghost" aria-label={tx(`Delete ${u}`, `${u} মুছুন`)} onClick={() => del(u)}><Trash2 className="h-4 w-4" /></Button>}</Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      {units.length === 0 && <Card><EmptyState kind="box" title={tx("No units yet", "এখনো কোনো ইউনিট নেই")} body={L(org.name)} /></Card>}
    </div>
  );
}
