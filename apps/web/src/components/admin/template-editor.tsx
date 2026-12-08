"use client";
import { useEffect, useRef, useState } from "react";
import { History, Mail, MessageSquare, PencilLine, RotateCcw, Save } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { TEMPLATES, type TemplateDef } from "@/data/templates";
import { resetTemplate, saveTemplate } from "@/services/templates";

const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
const Hl = ({ s }: { s: string }) => <>{s.split(/(\{\w+\})/g).map((p, i) => (/^\{\w+\}$/.test(p) ? <span key={i} className="rounded bg-brand-50 px-1 font-mono text-[12px] text-brand-700">{p}</span> : p))}</>;

export function TemplateCard({ t, onEdit }: { t: TemplateDef; onEdit: () => void }) {
  const { tx, L, lang, rel, num } = useI18n();
  const ed = useApp((s) => s.config.templates?.[t.id]);
  const text = ed ? ed[lang] : t[lang];
  return (
    <Card className="group flex flex-col p-4">
      <div className="flex items-center gap-2">
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", t.ch === "sms" ? "bg-[#eef0fb] text-academy-600" : "bg-studio-50 text-studio-600")}>{t.ch === "sms" ? <MessageSquare className="h-4 w-4" /> : <Mail className="h-4 w-4" />}</span>
        <div className="min-w-0 flex-1"><p className="text-[13.5px] font-semibold text-ink-900">{L(t.name)}</p><p className="font-mono text-[11px] text-ink-400">{t.id} · {t.ch.toUpperCase()}</p></div>
        {ed ? <span className="rounded-full bg-gold-50 px-2 py-0.5 text-[11px] font-semibold text-gold-700">{tx("Edited", "সম্পাদিত")} · v{num(ed.v)}</span> : <span className="rounded-full bg-ink-50 px-2 py-0.5 text-[11px] text-ink-500">{tx("Default", "ডিফল্ট")}</span>}
      </div>
      <p className="mt-3 flex-1 text-[13px] leading-relaxed text-ink-700"><Hl s={text} /></p>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-[11.5px] text-ink-400">{ed ? tx(`Changed ${rel(ed.at)}`, `${rel(ed.at)} বদলানো`) : ""}</span>
        <Button size="sm" variant="secondary" onClick={onEdit}><PencilLine className="h-3.5 w-3.5" />{tx("Edit", "সম্পাদনা")}</Button>
      </div>
    </Card>
  );
}

/** Edit a template in both languages with variable chips and a live preview. Saved edits are versioned and audited. */
export function TemplateEditor({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { tx, L } = useI18n();
  const t = TEMPLATES.find((x) => x.id === id);
  const ed = useApp((s) => (id ? s.config.templates?.[id] : undefined));
  const [d, setD] = useState({ en: "", bn: "", subject: "" });
  const [focus, setFocus] = useState<"en" | "bn" | "subject">("en");
  const refs = { en: useRef<HTMLTextAreaElement>(null), bn: useRef<HTMLTextAreaElement>(null), subject: useRef<HTMLInputElement>(null) };
  const [pv, setPv] = useState<"en" | "bn">("en");
  useEffect(() => { if (t) setD({ en: ed?.en ?? t.en, bn: ed?.bn ?? t.bn, subject: ed?.subject ?? t.subject ?? "" }); }, [t, ed]);
  if (!t) return <Dialog open={false} onOpenChange={onClose} title="">{null}</Dialog>;
  const missing = (s: string) => t.vars.filter((v) => !s.includes(`{${v}}`));
  const unknown = (s: string) => (s.match(/\{(\w+)\}/g) ?? []).map((x) => x.slice(1, -1)).filter((v) => !t.vars.includes(v));
  const probs = [...new Set([...missing(d.en), ...missing(d.bn)])];
  const bad = [...new Set([...unknown(d.en), ...unknown(d.bn), ...unknown(d.subject)])];
  const insert = (v: string) => {
    const el = refs[focus].current;
    const cur = d[focus];
    const at = el?.selectionStart ?? cur.length;
    const next = cur.slice(0, at) + `{${v}}` + cur.slice(el?.selectionEnd ?? at);
    setD({ ...d, [focus]: next });
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(at + v.length + 2, at + v.length + 2); });
  };
  const body = fill(d[pv], t.sample);
  const len = body.length;
  const ta = "w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-[13.5px] leading-relaxed outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20";
  return (
    <Dialog open={!!id} onOpenChange={(v) => !v && onClose()} size="lg" title={tx(`Edit: ${L(t.name)}`, `সম্পাদনা: ${L(t.name)}`)} description={`${t.id} · ${t.ch.toUpperCase()}${ed ? ` · v${ed.v}` : ""}`}
      footer={<>
        {ed && <Button variant="ghost" onClick={() => { resetTemplate(t.id); toast.success(tx("Back to default", "ডিফল্টে ফেরানো হয়েছে")); onClose(); }}><RotateCcw className="h-4 w-4" />{tx("Reset to default", "ডিফল্টে ফেরান")}</Button>}
        <Button variant="secondary" onClick={onClose}>{tx("Cancel", "বাতিল")}</Button>
        <Button disabled={!d.en.trim() || !d.bn.trim() || bad.length > 0} onClick={() => { saveTemplate(t.id, { en: d.en.trim(), bn: d.bn.trim(), subject: t.ch === "email" ? d.subject.trim() : undefined }); toast.success(tx("Template saved", "টেমপ্লেট সংরক্ষিত"), tx("New messages use it from now on. Logged to audit.", "এখন থেকে নতুন বার্তায় এটি ব্যবহার হবে। অডিটে লেখা হয়েছে।")); onClose(); }}><Save className="h-4 w-4" />{tx("Save new version", "নতুন সংস্করণ সংরক্ষণ")}</Button>
      </>}>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_260px]">
        <div className="space-y-3">
          <div>
            <p className="mb-1.5 text-[12px] font-semibold text-ink-600">{tx("Insert a variable", "ভেরিয়েবল যোগ করুন")}</p>
            <div className="flex flex-wrap gap-1.5">{t.vars.map((v) => <button key={v} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(v)} className="rounded-md border border-brand-200 bg-brand-50 px-2 py-1 font-mono text-[12px] text-brand-700 hover:bg-brand-100">{`{${v}}`}</button>)}</div>
          </div>
          {t.ch === "email" && <label className="block"><span className="mb-1 block text-[12.5px] font-medium text-ink-800">{tx("Subject", "বিষয়")}</span><input ref={refs.subject} value={d.subject} onFocus={() => setFocus("subject")} onChange={(e) => setD({ ...d, subject: e.target.value })} className={cn(ta, "h-10 py-0")} /></label>}
          <label className="block"><span className="mb-1 block text-[12.5px] font-medium text-ink-800">English</span><textarea ref={refs.en} rows={3} value={d.en} onFocus={() => { setFocus("en"); setPv("en"); }} onChange={(e) => setD({ ...d, en: e.target.value })} className={ta} /></label>
          <label className="block"><span className="mb-1 block text-[12.5px] font-medium text-ink-800">বাংলা</span><textarea ref={refs.bn} lang="bn" rows={3} value={d.bn} onFocus={() => { setFocus("bn"); setPv("bn"); }} onChange={(e) => setD({ ...d, bn: e.target.value })} className={ta} /></label>
          {probs.length > 0 && <p className="rounded-lg bg-warning-50 px-3 py-2 text-[12px] text-warning-700">{tx("Missing in one language: ", "এক ভাষায় নেই: ")}{probs.map((v) => `{${v}}`).join(", ")}</p>}
          {bad.length > 0 && <p className="rounded-lg bg-danger-50 px-3 py-2 text-[12px] text-danger-600">{tx("Unknown variable: ", "অজানা ভেরিয়েবল: ")}{bad.map((v) => `{${v}}`).join(", ")}</p>}
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between"><p className="text-[12px] font-semibold text-ink-600">{tx("Preview", "প্রিভিউ")}</p><div className="flex rounded-full bg-ink-50 p-0.5 text-[11px]">{(["en", "bn"] as const).map((l) => <button key={l} onClick={() => setPv(l)} className={cn("rounded-full px-2 py-0.5", pv === l ? "bg-white font-semibold shadow-sm" : "text-ink-500")}>{l === "en" ? "EN" : "বাং"}</button>)}</div></div>
          {t.ch === "sms" ? (
            <div className="rounded-[26px] bg-night-900 p-3">
              <div className="rounded-[18px] bg-[#f3f5f7] p-3">
                <p className="mb-2 text-center text-[10.5px] text-ink-400">UddoyktaHub · SMS</p>
                <div className="max-w-[90%] rounded-2xl rounded-bl-md bg-white px-3 py-2 text-[12.5px] leading-snug text-ink-900 shadow-sm">{body}</div>
                <p className={cn("mt-2 text-right text-[10.5px]", len > 160 ? "text-danger-600" : "text-ink-400")}>{len}/160 · {Math.max(1, Math.ceil(len / (pv === "bn" ? 70 : 160)))} {tx("part(s)", "অংশ")}</p>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-line">
              <div className="bg-night-900 px-3 py-2 text-[11px] text-white/70">UddoyktaHub</div>
              <div className="p-3"><p className="text-[13px] font-semibold text-ink-900">{fill(d.subject, t.sample)}</p><p className="mt-2 text-[12.5px] leading-relaxed text-ink-700">{body}</p></div>
            </div>
          )}
          <p className="mt-2 flex items-center gap-1 text-[11px] text-ink-400"><History className="h-3 w-3" />{tx("Sample values. Saving creates a new version; old messages keep their text.", "নমুনা মান। সংরক্ষণে নতুন সংস্করণ হয়; পুরনো বার্তা আগের মতো থাকে।")}</p>
        </div>
      </div>
    </Dialog>
  );
}
