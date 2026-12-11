"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, ChevronRight, Plus, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader, KeyValue } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, Sheet } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { programmeMetrics } from "@/services/outcomes";
import { DISTRICTS, DISTRICTS_BN } from "@/data/seed/people";
import { uid, daysFromNow } from "@/lib/utils";
import type { CohortMode, Programme } from "@/data/types";
import { CoverPicker } from "@/components/academy/lesson-media";
import { Cover } from "@/components/shared/cards";
import { cohortHeadcount } from "@/lib/cohort";
import { CohortModeTag } from "@/components/academy/cohort-mode";

function Programmes() {
  const { tx, L, num, bdt, date, lang } = useI18n();
  const { org, role } = useSession();
  const st = useApp();
  const sp = useSearchParams();
  const progs = st.programmes.filter((p) => p.orgId === org?.id);
  const [openId, setOpenId] = useState<string | null>(sp.get("open"));
  const [creating, setCreating] = useState(sp.get("new") === "1");
  const [cohortFor, setCohortFor] = useState<string | null>(null);
  const [f, setF] = useState<{ name: string; nameBn: string; sponsor: string; budget: string; target: string; district: string; cover?: string }>({ name: "", nameBn: "", sponsor: "", budget: "500000", target: "50", district: "Dhaka" });
  const [cf, setCf] = useState<{ name: string; courseId: string; trainerId: string; capacity: string; start: string; mode: CohortMode; venue: string; district: string }>({ name: "", courseId: st.courses[0]?.id ?? "", trainerId: "u_tanvir", capacity: "40", start: "14", mode: "online", venue: "", district: "Dhaka" });
  const [err, setErr] = useState<Record<string, string>>({});
  const open = progs.find((p) => p.id === openId);
  useEffect(() => { if (sp.get("new") === "1") setCreating(true); }, [sp]);
  function create() {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 3) e.name = tx("Enter a programme name", "কর্মসূচির নাম লিখুন");
    if (!(Number(f.budget) > 0)) e.budget = tx("Enter a budget in BDT", "টাকায় বাজেট লিখুন");
    if (!(Number.isInteger(Number(f.target)) && Number(f.target) > 0)) e.target = tx("Enter a beneficiary target", "উপকারভোগীর লক্ষ্য লিখুন");
    setErr(e);
    if (Object.keys(e).length) return;
    const p: Programme = { id: uid("p"), orgId: org!.id, name: { en: f.name.trim(), bn: f.nameBn.trim() || f.name.trim() }, sponsor: { en: f.sponsor || L(org!.name), bn: f.sponsor || L(org!.name) }, budget: Number(f.budget), spent: 0, target: Number(f.target), startDate: daysFromNow(14), endDate: daysFromNow(180), status: "draft", districts: [f.district], cover: f.cover };
    st.add("programmes", p);
    audit("programme.create", "programme", p.id);
    toast.success(tx("Programme created as draft", "কর্মসূচি খসড়া হিসেবে তৈরি"));
    setCreating(false); setOpenId(p.id);
  }
  function addCohort() {
    if (cf.name.trim().length < 3) return setErr({ cname: tx("Enter a cohort name", "ব্যাচের নাম লিখুন") });
    const cap = Number(cf.capacity), start = Number(cf.start);
    if (!Number.isInteger(cap) || cap < 1 || cap > 1000) return setErr({ cap: tx("Capacity must be a whole number from 1 to 1000", "আসন ১ থেকে ১০০০-এর মধ্যে পূর্ণসংখ্যা হতে হবে") });
    if (!Number.isInteger(start) || start < 0 || start > 365) return setErr({ start: tx("Start must be 0 to 365 days from today", "শুরু আজ থেকে ০ থেকে ৩৬৫ দিনের মধ্যে হতে হবে") });
    const inPerson = cf.mode !== "online";
    if (inPerson && cf.venue.trim().length < 3) return setErr({ venue: tx("Enter the venue", "স্থান লিখুন") });
    const p = progs.find((x) => x.id === cohortFor)!;
    const id = uid("ch");
    const venue = inPerson ? { en: cf.venue.trim(), bn: cf.venue.trim() } : { en: "Online", bn: "অনলাইন" };
    st.add("cohorts", { id, programmeId: p.id, orgId: p.orgId, courseId: cf.courseId, name: { en: cf.name.trim(), bn: cf.name.trim() }, trainerId: cf.trainerId, startDate: daysFromNow(Number(cf.start)), endDate: daysFromNow(Number(cf.start) + 60), capacity: cap, status: "planned", schedule: { en: "To be scheduled", bn: "সময়সূচি নির্ধারিত হবে" }, venue, mode: cf.mode, district: inPerson ? cf.district : undefined });
    audit("cohort.create", "cohort", id);
    toast.success(tx("Cohort added", "ব্যাচ যোগ হয়েছে"));
    setCohortFor(null); setErr({});
  }
  const trainers = st.users.filter((u) => st.memberships.some((m) => m.userId === u.id && m.roles.includes("TRN")));
  return (
    <div>
      <PageHeader title={tx("Programmes & cohorts", "কর্মসূচি ও ব্যাচ")} subtitle={tx("Set up sponsored programmes, add cohorts and follow progress.", "স্পনসরড কর্মসূচি তৈরি, ব্যাচ যোগ ও অগ্রগতি অনুসরণ।")} actions={role === "INS" && <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" />{tx("New programme", "নতুন কর্মসূচি")}</Button>} />
      <div className="space-y-3">
        {progs.map((p) => {
          const m = programmeMetrics(st, [p.id]);
          return (
            <motion.button key={p.id} layout whileHover={{ y: -2 }} onClick={() => setOpenId(p.id)} className="block w-full text-left">
              <Card className="grid grid-cols-1 gap-3 p-4 transition-shadow hover:shadow-raised md:grid-cols-[1.5fr_1fr_1fr_auto] md:items-center">
                <div className="flex min-w-0 items-center gap-3"><span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl"><Cover hue={290} photoId={p.id} src={p.cover} width={200} className="h-full w-full" /></span><div className="min-w-0"><div className="flex items-center gap-2"><p className="font-semibold text-ink-900">{L(p.name)}</p><StatusBadge status={p.status} /></div><p className="text-[12.5px] text-ink-500">{L(p.sponsor)}</p></div></div>
                <div className="text-[12.5px]"><p className="text-ink-500">{tx("Cohorts / learners", "ব্যাচ / শিক্ষার্থী")}</p><p className="font-medium tabular">{num(m.cohorts.length)} / {num(m.enrolled)}</p></div>
                <div><ProgressBar value={(m.enrolled / p.target) * 100} size="sm" label={tx("Target", "লক্ষ্য")} /><p className="mt-1 text-[11.5px] text-ink-500 tabular">{tx(`${m.enrolled} of ${p.target} target`, `লক্ষ্য ${num(p.target)}-এর ${num(m.enrolled)}`)}</p></div>
                <ChevronRight className="hidden h-5 w-5 text-ink-300 md:block" />
              </Card>
            </motion.button>
          );
        })}
        {progs.length === 0 && <Card><EmptyState kind="growth" title={tx("No programmes in this organization", "এই প্রতিষ্ঠানে কোনো কর্মসূচি নেই")} /></Card>}
      </div>

      <Sheet open={!!open} onOpenChange={(v) => !v && setOpenId(null)} side="right" title={open ? L(open.name) : ""} widthClass="w-[560px]">
        {open && (() => {
          const m = programmeMetrics(st, [open.id]);
          return (
            <div className="space-y-5 p-5">
              {role === "INS" ? <CoverPicker hue={290} title={L(open.name)} value={open.cover} onChange={(v) => { st.patch("programmes", open.id, { cover: v }); audit("programme.cover", "programme", open.id); }} note={tx("Shown on programme cards and the institutions page.", "কর্মসূচি কার্ড ও প্রতিষ্ঠান পেজে দেখায়।")} /> : open.cover && <Cover hue={290} src={open.cover} className="aspect-video w-full rounded-xl" />}
              <div><div className="flex items-center gap-2"><h2 className="text-[18px] font-semibold text-ink-900">{L(open.name)}</h2><StatusBadge status={open.status} /></div><p className="text-[13px] text-ink-500">{L(open.sponsor)}</p></div>
              <KeyValue items={[{ k: tx("Dates", "তারিখ"), v: `${date(open.startDate)} – ${date(open.endDate)}` }, { k: tx("Districts", "জেলা"), v: open.districts.join(", ") }, { k: tx("Budget (sample)", "বাজেট (নমুনা)"), v: bdt(open.budget) }, { k: tx("Target", "লক্ষ্য"), v: num(open.target) }]} />
              {open.status === "draft" && role === "INS" && <Button onClick={() => { st.patch("programmes", open.id, { status: "active" }); audit("programme.activate", "programme", open.id); toast.success(tx("Programme activated", "কর্মসূচি সক্রিয়")); }}>{tx("Activate programme", "কর্মসূচি সক্রিয় করুন")}</Button>}
              <div>
                <div className="mb-2 flex items-center justify-between"><p className="text-[14px] font-semibold text-ink-900">{tx("Cohorts", "ব্যাচ")}</p>{role === "INS" && <Button size="sm" variant="secondary" onClick={() => { setCohortFor(open.id); setCf({ ...cf, name: "", venue: "" }); }}><Plus className="h-3.5 w-3.5" />{tx("Add cohort", "ব্যাচ যোগ")}</Button>}</div>
                <ul className="space-y-2">
                  <AnimatePresence initial={false}>
                    {m.cohorts.map((c) => {
                      const n = cohortHeadcount(c, st.enrollments);
                      return (
                        <motion.li key={c.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                          <Link href={`/app/institution/cohorts/${c.id}`} className="flex items-center gap-3 rounded-lg border border-line p-3 hover:bg-ink-50">
                            <div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-1.5 text-[13.5px] font-medium text-ink-900">{L(c.name)}<CohortModeTag c={c} /></p><p className="flex items-center gap-3 text-[12px] text-ink-500"><span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" />{date(c.startDate)}</span><span className="flex items-center gap-1"><Users className="h-3 w-3" />{num(n)}/{num(c.capacity)}</span></p></div>
                            <StatusBadge status={c.status} /><ChevronRight className="h-4 w-4 text-ink-300" />
                          </Link>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                  {m.cohorts.length === 0 && <p className="text-[13px] text-ink-500">{tx("No cohorts yet.", "এখনো কোনো ব্যাচ নেই।")}</p>}
                </ul>
              </div>
            </div>
          );
        })()}
      </Sheet>

      <Dialog open={creating} onOpenChange={setCreating} title={tx("New programme", "নতুন কর্মসূচি")} footer={<Button onClick={create}>{tx("Create draft", "খসড়া তৈরি")}</Button>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={tx("Name (English)", "নাম (ইংরেজি)")} required error={err.name} className="sm:col-span-2"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label={tx("Name (Bangla)", "নাম (বাংলা)")} className="sm:col-span-2"><Input lang="bn" value={f.nameBn} onChange={(e) => setF({ ...f, nameBn: e.target.value })} /></Field>
          <Field label={tx("Sponsor", "স্পনসর")}><Input value={f.sponsor} onChange={(e) => setF({ ...f, sponsor: e.target.value })} placeholder={org ? L(org.name) : ""} /></Field>
          <Field label={tx("District", "জেলা")}><Select value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })}>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</Select></Field>
          <Field label={tx("Budget (BDT)", "বাজেট (টাকা)")} error={err.budget} hint={tx("FS cohort range ৳3–15 lakh (sample)", "FS ব্যাচ সীমা ৳৩–১৫ লাখ (নমুনা)")}><Input inputMode="numeric" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} /></Field>
          <Field label={tx("Beneficiary target", "উপকারভোগী লক্ষ্য")} error={err.target}><Input inputMode="numeric" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} /></Field>
          <div className="sm:col-span-2"><p className="mb-2 text-[13px] font-medium text-ink-800">{tx("Thumbnail", "থাম্বনেইল")} <span className="font-normal text-ink-400">{tx("(optional)", "(ঐচ্ছিক)")}</span></p><div className="max-w-[320px]"><CoverPicker hue={290} title={f.name || tx("New programme", "নতুন কর্মসূচি")} value={f.cover} onChange={(v) => setF({ ...f, cover: v })} note={tx("Shown on programme cards.", "কর্মসূচি কার্ডে দেখায়।")} /></div></div>
        </div>
      </Dialog>
      <Dialog open={!!cohortFor} onOpenChange={(v) => !v && setCohortFor(null)} title={tx("Add cohort", "ব্যাচ যোগ")} footer={<Button onClick={addCohort}>{tx("Add cohort", "ব্যাচ যোগ")}</Button>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={tx("Cohort name", "ব্যাচের নাম")} required error={err.cname} className="sm:col-span-2"><Input value={cf.name} onChange={(e) => setCf({ ...cf, name: e.target.value })} /></Field>
          <Field label={tx("Course", "কোর্স")}><Select value={cf.courseId} onChange={(e) => setCf({ ...cf, courseId: e.target.value })}>{st.courses.filter((c) => c.status === "published").map((c) => <option key={c.id} value={c.id}>{L(c.title)}</option>)}</Select></Field>
          <Field label={tx("Trainer", "প্রশিক্ষক")}><Select value={cf.trainerId} onChange={(e) => setCf({ ...cf, trainerId: e.target.value })}>{trainers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
          <Field label={tx("Capacity", "আসন")} error={err.cap}><Input inputMode="numeric" value={cf.capacity} onChange={(e) => setCf({ ...cf, capacity: e.target.value })} /></Field>
          <Field label={tx("Starts in (days)", "শুরু (দিন পর)")} error={err.start}><Input inputMode="numeric" value={cf.start} onChange={(e) => setCf({ ...cf, start: e.target.value })} /></Field>
          <Field label={tx("Class type", "ক্লাসের ধরন")} className="sm:col-span-2"><Select value={cf.mode} onChange={(e) => setCf({ ...cf, mode: e.target.value as CohortMode })}><option value="online">{tx("Online", "অনলাইন")}</option><option value="offline">{tx("Offline (in person)", "অফলাইন (সরাসরি)")}</option><option value="hybrid">{tx("Hybrid", "হাইব্রিড")}</option></Select></Field>
          {cf.mode !== "online" && <>
            <Field label={tx("Venue", "স্থান")} required error={err.venue}><Input value={cf.venue} onChange={(e) => setCf({ ...cf, venue: e.target.value })} placeholder={tx("e.g. Business School room 304", "যেমন বিজনেস স্কুল কক্ষ ৩০৪")} /></Field>
            <Field label={tx("District", "জেলা")}><Select value={cf.district} onChange={(e) => setCf({ ...cf, district: e.target.value })}>{DISTRICTS.map((d) => <option key={d} value={d}>{lang === "bn" ? DISTRICTS_BN[d] ?? d : d}</option>)}</Select></Field>
          </>}
        </div>
      </Dialog>
    </div>
  );
}

/** L-30 Programmes (FR-ORG-004, FR-LMS-004). */
export default function ProgrammesPage() { return <Suspense><Programmes /></Suspense>; }
