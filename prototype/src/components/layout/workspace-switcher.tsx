"use client";
import { useRouter } from "next/navigation";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { useSession } from "@/hooks/use-session";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { ROLES } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import type { RoleCode } from "@/data/types";

export function OrgGlyph({ name, hue, size = 28 }: { name: string; hue: string; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white" style={{ width: size, height: size, background: hue }}>
      {name.replace(/[^A-Za-zঀ-৿]/g, "").slice(0, 1)}
    </span>
  );
}

export function WorkspaceSwitcher({ collapsed, dark }: { collapsed?: boolean; dark?: boolean }) {
  const { contexts, org, role, session } = useSession();
  const switchContext = useApp((s) => s.switchContext);
  const { L, tx } = useI18n();
  const router = useRouter();
  if (!org || !role) return null;
  const byOrg = contexts.reduce<Record<string, typeof contexts>>((a, c) => ((a[c.orgId] ||= []).push(c), a), {});

  function go(orgId: string, r: RoleCode) {
    if (orgId === session.orgId && r === role) return;
    switchContext(orgId, r);
    audit("context.switch", "session", session.userId ?? "", { detail: `${orgId} / ${r}` });
    const o = contexts.find((c) => c.orgId === orgId)!.org;
    toast.success(tx("Workspace switched", "ওয়ার্কস্পেস পরিবর্তিত"), `${L(o.name)} · ${L(ROLES[r].short)}`);
    router.push(ROLES[r].home);
  }

  return (
    <Menu>
      <MenuTrigger asChild>
        <button
          className={cn(
            dark ? "group flex w-full items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.04] p-1.5 text-left transition-colors hover:bg-white/[0.08] data-[state=open]:bg-white/[0.08]" : "group flex w-full items-center gap-2.5 rounded-lg border border-transparent p-1.5 text-left transition-colors hover:border-line hover:bg-surface data-[state=open]:border-line data-[state=open]:bg-surface",
            collapsed && "justify-center",
          )}
          aria-label={tx("Switch organization or role", "প্রতিষ্ঠান বা ভূমিকা পরিবর্তন")}
        >
          <OrgGlyph name={org.name.en} hue={ROLES[role].tone} />
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate text-[13px] font-semibold", dark ? "text-white" : "text-ink-900")}>{L(org.name)}</span>
                <span className={cn("block truncate text-[11.5px]", dark ? "text-white/50" : "text-ink-500")}>{L(ROLES[role].name)}</span>
              </span>
              <ChevronsUpDown className={cn("h-3.5 w-3.5 shrink-0", dark ? "text-white/40" : "text-ink-400")} />
            </>
          )}
        </button>
      </MenuTrigger>
      <MenuContent align="start" className="w-[280px]">
        {Object.entries(byOrg).map(([oid, cs], idx) => (
          <div key={oid}>
            {idx > 0 && <MenuSeparator />}
            <MenuLabel>{L(cs[0].org.name)}</MenuLabel>
            {cs.map((c) => (
              <MenuItem key={c.role} onSelect={() => go(c.orgId, c.role)} icon={<OrgGlyph name={c.org.name.en} hue={ROLES[c.role].tone} size={20} />}>
                <span className="flex-1">{L(ROLES[c.role].name)}</span>
                {c.orgId === session.orgId && c.role === role && <Check className="h-4 w-4 text-brand-600" />}
              </MenuItem>
            ))}
          </div>
        ))}
        <MenuSeparator />
        <MenuItem icon={<Plus />} onSelect={() => router.push("/login")}>
          {tx("Sign in as another demo persona", "অন্য ডেমো পারসোনা হিসেবে সাইন ইন")}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
