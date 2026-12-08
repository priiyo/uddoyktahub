"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Award, Briefcase, FileText, Plus, Sparkles, Trash2 } from "lucide-react";
import { useApp } from "@/store";
import { useI18n, Code } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { EntHero } from "@/components/ent/kit";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Tabs } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty";
import { StatusBadge } from "@/components/shared/status";
import { FileDrop } from "@/components/shared/file-drop";
import { CoverPicker } from "@/components/academy/lesson-media";
import { Cover } from "@/components/shared/cards";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { uid } from "@/lib/utils";
import type { PortfolioItem } from "@/data/types";

const ICON = { skill: Sparkles, credential: Award, project: Briefcase, sample: FileText };
const TONE = { skill: "#3c4aa8", credential: "#c27a12", project: "#0f5c4d", sample: "#b04a1e" };

/** E-04 portfolio of skills, credentials, projects and work samples (FR-ENT-006). */
export default function Portfolio() {
  const { tx, date, L, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [tab, setTab] = useState<"all" | PortfolioItem["kind"]>("all");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<{ kind: PortfolioItem["kind"]; title: string; detail: string; file: string; cover?: string }>({ kind: "project", title: "", detail: "", file: "" });
  const [err, setErr] = useState("");
  if (!user) return null;
  const mine = st.portfolio.filter((p) => p.userId === user.id);
  const certs = st.certificates.filter((c) => c.userId === user.id && c.status === "valid");
  const view = tab === "all" ? mine : mine.filter((p) => p.kind === tab);
  const label = { skill: tx("Skill", "দক্ষতা"), credential: tx("Credential", "সনদ"), project: tx("Project", "প্রকল্প"), sample: tx("Work sample", "কাজের নমুনা") };
  return (
    <div>
      <EntHero
        eyebrow={tx("Portfolio", "পোর্টফোলিও")}
        title={tx("Show what you can do", "দেখান আপনি কী পারেন")}
        sub={tx("Items appear on your public seller profile, so buyers and sponsors can trust your work.", "আইটেমগুলো আপনার পাবলিক বিক্রেতা প্রোফাইলে দেখা যায়, যাতে ক্রেতা ও স্পনসররা আস্থা পান।")}
        actions={<Button variant="lime" onClick={() => setOpen(true)}><Plus className="h-4 w-4" />{tx("Add item", "আইটেম যোগ")}</Button>}
        art={
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
            {(["skill", "credential", "project", "sample"] as const).map((k, i) => { const I = ICON[k]; const n = mine.filter((p) => p.kind === k).length; return (
              <motion.div key={k} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.08, duration: 0.5 }} className="rounded-2xl border border-white/10 bg-white/[0.05] p-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${TONE[k]}`, color: "#fff" }}><I className="h-4 w-4" /></span>
                <p className="mt-2 text-[22px] leading-none font-semibold tabular">{num(n)}</p>
                <p className="mt-1 text-[11.5px] text-white/60">{label[k]}</p>
              </motion.div>); })}
          </div>
        }
      />
      <Tabs id="pf" value={tab} onChange={setTab} tabs={[{ value: "all", label: tx("All", "সব"), count: mine.length }, ...(["skill", "credential", "project", "sample"] as const).map((k) => ({ value: k, label: label[k], count: mine.filter((p) => p.kind === k).length }))]} />
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence>
          {view.map((p) => {
            const I = ICON[p.kind];
            return (
              <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                <Card className="group relative h-full overflow-hidden rounded-[20px] p-4 transition hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-24px_rgba(16,48,42,0.5)]">
                  <span className="absolute inset-x-0 top-0 h-1" style={{ background: TONE[p.kind] }} />
                  {p.cover && <div className="relative -mx-4 -mt-4 mb-3 h-36 overflow-hidden"><Cover hue={150} src={p.cover} className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]" /></div>}
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `${TONE[p.kind]}14`, color: TONE[p.kind] }}><I className="h-[18px] w-[18px]" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11.5px] font-medium text-ink-400">{label[p.kind]}</p>
                      <h3 className="text-[14px] font-semibold">{p.title}</h3>
                      <p className="mt-1 text-[12.5px] text-ink-500">{p.detail}</p>
                      {p.file && <p className="mt-2 flex items-center gap-2 text-[12px] text-ink-600"><FileText className="h-3.5 w-3.5" />{p.file} <StatusBadge status={p.scan ?? "clean"} /></p>}
                      <p className="mt-2 text-[11.5px] text-ink-400">{date(p.createdAt)}</p>
                    </div>
                    <button onClick={() => { st.remove("portfolio", p.id); audit("portfolio.remove", "portfolio", p.id); toast.info(tx("Item removed", "আইটেম সরানো হয়েছে")); }} className="rounded p-1 text-ink-300 transition-opacity group-hover:opacity-100 hover:text-danger-600 focus:opacity-100 [@media(hover:hover)]:opacity-0" aria-label={tx("Delete", "মুছুন")}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      {view.length === 0 && <Card className="mt-5"><EmptyState kind="box" title={tx("Nothing here yet", "এখনো কিছু নেই")} body={tx("Add a project or a work sample to build trust with buyers.", "ক্রেতাদের আস্থা পেতে একটি প্রকল্প বা কাজের নমুনা যোগ করুন।")} action={<Button size="sm" onClick={() => setOpen(true)}>{tx("Add item", "আইটেম যোগ")}</Button>} /></Card>}
      {certs.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-[15px] font-semibold">{tx("UddoyktaHub certificates", "উদ্যোক্তাহাব সনদ")}</h2>
          <div className="flex flex-wrap gap-2">{certs.map((c) => <span key={c.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[12.5px]"><Award className="h-3.5 w-3.5 text-gold-500" />{L(st.courses.find((x) => x.id === c.courseId)?.title)} · {<Code v={c.code} />}</span>)}</div>
        </div>
      )}
      <Dialog open={open} onOpenChange={setOpen} title={tx("Add portfolio item", "পোর্টফোলিও আইটেম যোগ")} footer={<><Button variant="secondary" onClick={() => setOpen(false)}>{tx("Cancel", "বাতিল")}</Button><Button onClick={() => {
        if (f.title.trim().length < 3) return setErr(tx("Add a title (3+ characters).", "শিরোনাম দিন (৩+ অক্ষর)।"));
        st.add("portfolio", { id: uid("pf"), userId: user.id, kind: f.kind, title: f.title.trim(), detail: f.detail.trim(), file: f.file || undefined, scan: f.file ? "clean" : undefined, cover: f.kind !== "skill" ? f.cover : undefined, createdAt: new Date().toISOString() });
        audit("portfolio.add", "portfolio", f.title);
        toast.success(tx("Added to portfolio", "পোর্টফোলিওতে যোগ হয়েছে"));
        setOpen(false); setF({ kind: "project", title: "", detail: "", file: "" }); setErr("");
      }}>{tx("Save", "সংরক্ষণ")}</Button></>}>
        <div className="space-y-4">
          <Field label={tx("Type", "ধরন")} htmlFor="pk"><Select id="pk" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as PortfolioItem["kind"] })}>{(["skill", "credential", "project", "sample"] as const).map((k) => <option key={k} value={k}>{label[k]}</option>)}</Select></Field>
          <Field label={tx("Title", "শিরোনাম")} htmlFor="pt" required error={err}><Input id="pt" value={f.title} onChange={(e) => { setF({ ...f, title: e.target.value }); setErr(""); }} /></Field>
          <Field label={tx("Details", "বিস্তারিত")} htmlFor="pd"><Textarea id="pd" value={f.detail} onChange={(e) => setF({ ...f, detail: e.target.value })} /></Field>
          {f.kind !== "skill" && <div><p className="mb-2 text-[13px] font-medium text-ink-800">{tx("Thumbnail", "থাম্বনেইল")} <span className="font-normal text-ink-400">{tx("(optional)", "(ঐচ্ছিক)")}</span></p><div className="max-w-[300px]"><CoverPicker hue={150} title={f.title || tx("Your work", "আপনার কাজ")} value={f.cover} onChange={(v) => setF((s) => ({ ...s, cover: v }))} note={tx("Shown on the item card and your public profile.", "আইটেম কার্ড ও পাবলিক প্রোফাইলে দেখায়।")} /></div></div>}
          {f.file ? <p className="text-[13px] text-success-600">✓ {f.file}</p> : <FileDrop compact onDone={(x) => setF((s) => ({ ...s, file: x.name }))} />}
        </div>
      </Dialog>
    </div>
  );
}
