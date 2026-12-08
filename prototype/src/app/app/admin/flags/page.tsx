"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronDown, EyeOff, History, Layers, Lock, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { setFlagAudience, toggleFlag } from "@/services/admin";
import { FLAG_PATHS, FLAG_SPOTS } from "@/lib/flags";
import { ROLES } from "@/lib/rbac";
import { NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";
import type { FeatureFlag, FlagAudience, RoleCode } from "@/data/types";

const ROLE_KEYS: RoleCode[] = ["ENT", "TRN", "INS", "SME", "SEL", "BUY", "OPS", "FIN", "SUP", "ADM", "AUD"];

function FlagRow({ f }: { f: FeatureFlag }) {
  const { tx, L, lang, rel } = useI18n();
  const st = useApp();
  const [open, setOpen] = useState(false);
  const locked = f.key === "wallet";
  const a: FlagAudience = f.audience ?? { mode: "all" };
  const set = (p: Partial<FlagAudience>) => { setFlagAudience(f.key, { ...a, ...p }); toast.success(tx("Audience saved", "দর্শক সংরক্ষিত"), tx("Logged to audit.", "অডিটে লেখা হয়েছে।")); };
  const paths = FLAG_PATHS[f.key] ?? [];
  const menus = Object.values(NAV).flatMap((secs) => secs.flatMap((s) => s.items)).filter((it) => paths.some((p) => it.href === p || it.href.startsWith(p + "/")));
  const menuNames = [...new Set(menus.map((m) => L(m.label)))];
  const who = !f.enabled ? tx("Off for everyone", "সবার জন্য বন্ধ") : a.mode === "all" ? tx("On for everyone", "সবার জন্য চালু") : a.mode === "roles" ? tx(`On for ${(a.roles ?? []).length} role(s)`, `${(a.roles ?? []).length}টি ভূমিকায় চালু`) : tx(`On for ${(a.cohorts ?? []).length} cohort(s)`, `${(a.cohorts ?? []).length}টি ব্যাচে চালু`);
  const changer = f.changedBy ? st.users.find((u) => u.id === f.changedBy)?.name : null;
  return (
    <Card className={cn("overflow-hidden transition-shadow", open && "shadow-raised")}>
      <div className="flex items-center gap-4 px-5 py-4">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", f.enabled ? "bg-brand-50 text-brand-700" : "bg-ink-50 text-ink-400")}>{locked ? <Lock className="h-4 w-4" /> : f.enabled ? <Layers className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</span>
        <button onClick={() => !locked && setOpen(!open)} className="min-w-0 flex-1 text-left">
          <p className="text-[14px] font-semibold text-ink-900">{L(f.label)}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-ink-500"><span className="font-mono">{f.key}</span><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", f.enabled ? "bg-success-50 text-success-700" : "bg-ink-100 text-ink-600")}>{who}</span>{f.changedAt && <span>{tx("changed", "বদলানো")} {rel(f.changedAt)}{changer ? ` · ${changer}` : ""}</span>}</p>
        </button>
        {!locked && <button onClick={() => setOpen(!open)} aria-label={tx("Who sees it", "কারা দেখবে")} className="hidden rounded-full p-1.5 text-ink-400 hover:bg-ink-50 sm:block"><ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} /></button>}
        <Switch checked={f.enabled} disabled={locked} onChange={(v) => { toggleFlag(f.key, v); toast.success(v ? tx("Turned on", "চালু হয়েছে") : tx("Turned off: hidden from menus and pages", "বন্ধ: মেনু ও পেজ থেকে লুকানো"), tx("Logged to audit.", "অডিটে লেখা হয়েছে।")); }} label={L(f.label)} />
      </div>
      <AnimatePresence initial={false}>
        {open && !locked && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="space-y-4 border-t border-line bg-[#f7faf8] px-5 py-4">
              <div>
                <p className="mb-2 text-[12.5px] font-semibold text-ink-800">{tx("Who gets it when on", "চালু থাকলে কারা পাবে")}</p>
                <div className="flex rounded-xl bg-white p-1 ring-1 ring-line">
                  {([["all", tx("Everyone", "সবাই")], ["roles", tx("Chosen roles", "নির্দিষ্ট ভূমিকা")], ["cohorts", tx("Chosen cohorts", "নির্দিষ্ট ব্যাচ")]] as const).map(([m, l]) => (
                    <button key={m} onClick={() => set({ mode: m })} className={cn("flex-1 rounded-lg px-2 py-2 text-[12.5px] font-medium transition-colors", a.mode === m ? "bg-night-900 text-white" : "text-ink-600 hover:text-ink-900")}>{l}</button>
                  ))}
                </div>
              </div>
              {a.mode === "roles" && (
                <div className="flex flex-wrap gap-1.5">{ROLE_KEYS.map((r) => { const on = (a.roles ?? []).includes(r); return <button key={r} onClick={() => set({ roles: on ? (a.roles ?? []).filter((x) => x !== r) : [...(a.roles ?? []), r] })} className="rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors" style={on ? { background: ROLES[r].tone, borderColor: ROLES[r].tone, color: "#fff" } : { borderColor: "#e3e7ea", background: "#fff" }}>{L(ROLES[r].short)}</button>; })}</div>
              )}
              {a.mode === "cohorts" && (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">{st.cohorts.map((c) => { const on = (a.cohorts ?? []).includes(c.id); return <button key={c.id} onClick={() => set({ cohorts: on ? (a.cohorts ?? []).filter((x) => x !== c.id) : [...(a.cohorts ?? []), c.id] })} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-[12.5px] transition-colors", on ? "border-brand-500 bg-brand-50 text-ink-900" : "border-line bg-white text-ink-700")}><Users className={cn("h-3.5 w-3.5 shrink-0", on ? "text-brand-600" : "text-ink-400")} /><span className="truncate">{L(c.name)}</span></button>; })}</div>
              )}
              <div className="rounded-xl bg-white p-3 text-[12px] ring-1 ring-line">
                <p className="font-semibold text-ink-800">{tx("When off, this is hidden:", "বন্ধ থাকলে যা লুকানো থাকে:")}</p>
                <p className="mt-1 text-ink-600">{menuNames.length > 0 ? `${tx("Menu items", "মেনু")}: ${menuNames.join(", ")} · ${tx("Pages", "পেজ")}: ${paths.join(", ")}` : FLAG_SPOTS[f.key]?.[lang] ?? "—"}</p>
              </div>
              <p className="text-[11.5px] text-ink-400">{f.note}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

/** X-12 Feature flags (FR-ADM-007): on/off per everyone, role or cohort; off really hides menus and pages; every change is audited. Wallet/escrow stays locked off (BR-012, C-02). */
export default function Flags() {
  const { tx, rel } = useI18n();
  const st = useApp();
  const log = st.audit.filter((e) => e.action.startsWith("flag.")).slice(0, 8);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={tx("Feature flags", "ফিচার ফ্ল্যাগ")} subtitle={tx("Turn a feature on for everyone, some roles or some cohorts. Off means gone from menus and pages.", "ফিচার সবার, কিছু ভূমিকা বা কিছু ব্যাচের জন্য চালু করুন। বন্ধ মানে মেনু ও পেজ থেকে সরানো।")} />
      <div className="space-y-3">{st.flags.map((f) => <FlagRow key={f.key} f={f} />)}</div>
      <Card className="mt-6 p-5">
        <p className="mb-3 flex items-center gap-2 text-[14px] font-semibold text-ink-900"><History className="h-4 w-4 text-ink-400" />{tx("Recent flag changes", "সাম্প্রতিক ফ্ল্যাগ পরিবর্তন")}</p>
        {log.length === 0 ? <p className="text-[13px] text-ink-500">{tx("No changes yet.", "এখনো কোনো পরিবর্তন নেই।")}</p> : (
          <ul className="space-y-2">{log.map((e) => <li key={e.id} className="flex flex-wrap items-center gap-2 text-[12.5px]"><span className="font-mono text-ink-900">{e.entityId}</span><span className="rounded bg-ink-100 px-1.5 text-[11px]">{e.action.replace("flag.", "")}</span><span className="text-ink-600">{e.detail}</span><span className="ml-auto text-ink-400">{st.users.find((u) => u.id === e.actorId)?.name} · {rel(e.at)}</span></li>)}</ul>
        )}
      </Card>
    </div>
  );
}
