"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, Reorder, motion } from "motion/react";
import { ArrowDown, ArrowUp, GripVertical, History, Plus, Save, Send, Trash2, UploadCloud } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { toast } from "@/components/ui/toast";
import { audit, notify } from "@/services/core";
import { lessonsOf } from "@/services/academy";
import { uid } from "@/lib/utils";
import type { Course, Lesson } from "@/data/types";

/** L-20 Course editor: bilingual metadata, modules and lessons, draft → review → publish with versioning (FR-LMS-001/002/003). */
export default function CourseEditor() {
  const { courseId } = useParams<{ courseId: string }>();
  const { tx, L, num } = useI18n();
  const { role } = useSession();
  const st = useApp();
  const c = st.courses.find((x) => x.id === courseId);
  const [d, setD] = useState<Course | null>(c ? structuredClone(c) : null);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { if (c && !d) setD(structuredClone(c)); }, [c, d]);
  if (!c || !d) return <EmptyState title={tx("Course not found", "কোর্স পাওয়া যায়নি")} />;
  const ro = role === "AUD";
  const up = (p: Partial<Course>) => { setD({ ...d, ...p }); setDirty(true); };
  const setMod = (mi: number, p: Partial<Course["modules"][number]>) => up({ modules: d.modules.map((m, i) => (i === mi ? { ...m, ...p } : m)) });
  const setLesson = (mi: number, li: number, p: Partial<Lesson>) => setMod(mi, { lessons: d.modules[mi].lessons.map((l, i) => (i === li ? { ...l, ...p } : l)) });
  function save(status?: Course["status"]) {
    if (!d!.title.en.trim() || !d!.title.bn.trim()) return toast.error(tx("Both English and Bangla titles are required", "ইংরেজি ও বাংলা দুই শিরোনামই প্রয়োজন"));
    const publishing = status === "published";
    const next = { ...d!, status: status ?? d!.status, updatedAt: new Date().toISOString(), version: publishing ? d!.version + 1 : d!.version };
    st.patch("courses", c!.id, next);
    if (publishing) st.add("courseVersions", { id: uid("cv"), courseId: c!.id, version: next.version, note: tx("Published from editor", "এডিটর থেকে প্রকাশিত"), by: st.session.userId!, at: next.updatedAt, status: "published", lessons: lessonsOf(next).length });
    audit(publishing ? "course.publish" : status === "review" ? "course.submit_review" : "course.save", "course", c!.id, { detail: `v${next.version}` });
    if (status === "review") st.users.filter((u) => st.memberships.some((m) => m.userId === u.id && m.roles.includes("ADM"))).forEach((u) => notify(u.id, { en: "Course submitted for review", bn: "কোর্স পর্যালোচনায় জমা" }, next.title, "system", `/app/content/courses/${c!.id}/edit`));
    setD(next); setDirty(false);
    toast.success(publishing ? tx(`Published as version ${next.version}`, `সংস্করণ ${num(next.version)} হিসেবে প্রকাশিত`) : status === "review" ? tx("Submitted for review", "পর্যালোচনায় জমা হয়েছে") : tx("Draft saved", "খসড়া সংরক্ষিত"));
  }
  return (
    <div>
      <PageHeader crumbs={[{ label: tx("Content", "কনটেন্ট"), href: "/app/content" }, { label: L(d.title) }]} title={L(d.title)} meta={<><StatusBadge status={d.status} /><span className="text-[12.5px] text-ink-500">v{num(d.version)}</span>{dirty && <span className="text-[12.5px] font-medium text-gold-700">● {tx("Unsaved changes", "অসংরক্ষিত পরিবর্তন")}</span>}</>}
        actions={!ro && <>
          <Link href={`/app/content/courses/${c.id}/versions`}><Button variant="ghost"><History className="h-4 w-4" />{tx("Versions", "সংস্করণ")}</Button></Link>
          <Button variant="secondary" onClick={() => save()}><Save className="h-4 w-4" />{tx("Save draft", "খসড়া সংরক্ষণ")}</Button>
          {role === "ADM" ? <Button onClick={() => save("published")}><UploadCloud className="h-4 w-4" />{tx("Publish", "প্রকাশ")}</Button> : <Button onClick={() => save("review")}><Send className="h-4 w-4" />{tx("Submit for review", "পর্যালোচনায় জমা")}</Button>}
        </>} />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Card>
            <CardHeader title={tx("Course details", "কোর্সের বিবরণ")} />
            <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
              <Field label={tx("Title (English)", "শিরোনাম (ইংরেজি)")} required htmlFor="te"><Input id="te" disabled={ro} value={d.title.en} onChange={(e) => up({ title: { ...d.title, en: e.target.value } })} /></Field>
              <Field label={tx("Title (Bangla)", "শিরোনাম (বাংলা)")} required htmlFor="tb"><Input id="tb" lang="bn" disabled={ro} value={d.title.bn} onChange={(e) => up({ title: { ...d.title, bn: e.target.value } })} /></Field>
              <Field label={tx("Summary (English)", "সারসংক্ষেপ (ইংরেজি)")} htmlFor="se"><Textarea id="se" rows={3} disabled={ro} value={d.summary.en} onChange={(e) => up({ summary: { ...d.summary, en: e.target.value } })} /></Field>
              <Field label={tx("Summary (Bangla)", "সারসংক্ষেপ (বাংলা)")} htmlFor="sb"><Textarea id="sb" lang="bn" rows={3} disabled={ro} value={d.summary.bn} onChange={(e) => up({ summary: { ...d.summary, bn: e.target.value } })} /></Field>
            </div>
          </Card>
          <Card>
            <CardHeader title={tx("Curriculum", "পাঠ্যক্রম")} subtitle={tx("Drag modules to reorder; use arrows to move lessons.", "মডিউল টেনে সাজান; পাঠ সরাতে তীর ব্যবহার করুন।")} action={!ro && <Button size="sm" variant="secondary" onClick={() => up({ modules: [...d.modules, { id: uid("m"), title: { en: `Module ${d.modules.length + 1}`, bn: `মডিউল ${d.modules.length + 1}` }, lessons: [] }] })}><Plus className="h-3.5 w-3.5" />{tx("Module", "মডিউল")}</Button>} />
            <Reorder.Group axis="y" values={d.modules} onReorder={(m) => up({ modules: m })} className="space-y-3 px-5 pb-5">
              {d.modules.map((m, mi) => (
                <Reorder.Item key={m.id} value={m} dragListener={!ro} className="rounded-lg border border-line bg-surface">
                  <div className="flex items-center gap-2 border-b border-line bg-ink-50/60 px-3 py-2">
                    <GripVertical className="h-4 w-4 cursor-grab text-ink-300" aria-hidden />
                    <Input aria-label={tx("Module title", "মডিউলের শিরোনাম")} disabled={ro} className="h-8 flex-1 bg-surface" value={L(m.title)} onChange={(e) => setMod(mi, { title: { ...m.title, [st.lang]: e.target.value } })} />
                    {!ro && <Button size="icon-sm" variant="danger-ghost" aria-label={tx("Delete module", "মডিউল মুছুন")} onClick={() => up({ modules: d.modules.filter((_, i) => i !== mi) })}><Trash2 className="h-4 w-4" /></Button>}
                  </div>
                  <ul className="divide-y divide-line">
                    <AnimatePresence initial={false}>
                      {m.lessons.map((l, li) => (
                        <motion.li key={l.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="flex flex-wrap items-center gap-2 px-3 py-2">
                          <Input aria-label={tx("Lesson title", "পাঠের শিরোনাম")} disabled={ro} className="h-8 min-w-[160px] flex-1" value={L(l.title)} onChange={(e) => setLesson(mi, li, { title: { ...l.title, [st.lang]: e.target.value } })} />
                          <Select aria-label={tx("Lesson type", "পাঠের ধরন")} disabled={ro} className="h-8 w-32" value={l.kind} onChange={(e) => setLesson(mi, li, { kind: e.target.value as Lesson["kind"] })}>{(["video", "reading", "quiz", "assignment", "live"] as const).map((k) => <option key={k} value={k}>{k}</option>)}</Select>
                          <Input aria-label={tx("Minutes", "মিনিট")} disabled={ro} className="h-8 w-16" inputMode="numeric" value={l.minutes} onChange={(e) => setLesson(mi, li, { minutes: Number(e.target.value) || 0 })} />
                          {!ro && <span className="flex">
                            <Button size="icon-sm" variant="ghost" aria-label={tx("Move up", "উপরে")} disabled={li === 0} onClick={() => { const ls = [...m.lessons]; [ls[li - 1], ls[li]] = [ls[li], ls[li - 1]]; setMod(mi, { lessons: ls }); }}><ArrowUp className="h-3.5 w-3.5" /></Button>
                            <Button size="icon-sm" variant="ghost" aria-label={tx("Move down", "নিচে")} disabled={li === m.lessons.length - 1} onClick={() => { const ls = [...m.lessons]; [ls[li + 1], ls[li]] = [ls[li], ls[li + 1]]; setMod(mi, { lessons: ls }); }}><ArrowDown className="h-3.5 w-3.5" /></Button>
                            <Button size="icon-sm" variant="danger-ghost" aria-label={tx("Delete lesson", "পাঠ মুছুন")} onClick={() => setMod(mi, { lessons: m.lessons.filter((_, i) => i !== li) })}><Trash2 className="h-3.5 w-3.5" /></Button>
                          </span>}
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                  {!ro && <button onClick={() => setMod(mi, { lessons: [...m.lessons, { id: uid("l"), title: { en: "New lesson", bn: "নতুন পাঠ" }, kind: "reading", minutes: 10 }] })} className="flex w-full items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium text-brand-700 hover:bg-brand-50"><Plus className="h-3.5 w-3.5" />{tx("Add lesson", "পাঠ যোগ করুন")}</button>}
                </Reorder.Item>
              ))}
            </Reorder.Group>
          </Card>
        </div>
        <div className="space-y-5">
          <Card className="p-5">
            <p className="mb-3 text-[13.5px] font-semibold text-ink-900">{tx("Settings", "সেটিংস")}</p>
            <div className="space-y-3">
              <Field label={tx("Level", "স্তর")}><Select disabled={ro} value={d.level} onChange={(e) => up({ level: e.target.value as Course["level"] })}>{["beginner", "intermediate", "advanced"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
              <Field label={tx("Category", "বিভাগ")}><Select disabled={ro} value={d.category} onChange={(e) => up({ category: e.target.value as Course["category"] })}>{["business", "digital", "finance", "marketing", "craft", "agri"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
              <Field label={tx("Self-paced price (BDT)", "স্ব-গতির মূল্য (টাকা)")} hint={tx("FS range ৳1,500–8,000 (sample). 0 = sponsored only.", "FS সীমা ৳১,৫০০–৮,০০০ (নমুনা)। ০ = শুধু স্পনসরড।")}><Input disabled={ro} inputMode="numeric" value={d.price} onChange={(e) => up({ price: Number(e.target.value) || 0 })} /></Field>
              <Field label={tx("Teaching language", "শিক্ষার ভাষা")}><Select disabled={ro} value={d.language} onChange={(e) => up({ language: e.target.value as Course["language"] })}><option value="both">Bangla + English</option><option value="bn">Bangla</option><option value="en">English</option></Select></Field>
            </div>
          </Card>
          <Card className="p-5 text-[12.5px] text-ink-600"><p className="font-semibold text-ink-900">{tx("Publishing workflow", "প্রকাশ প্রক্রিয়া")}</p><ol className="mt-2 list-decimal space-y-1 pl-4"><li>{tx("Trainer saves a draft", "প্রশিক্ষক খসড়া সংরক্ষণ করেন")}</li><li>{tx("Trainer submits for review", "প্রশিক্ষক পর্যালোচনায় জমা দেন")}</li><li>{tx("Admin publishes; a new version is recorded", "অ্যাডমিন প্রকাশ করেন; নতুন সংস্করণ রেকর্ড হয়")}</li></ol><p className="mt-2 text-ink-400">{tx("Enrolled learners keep their progress across versions.", "সংস্করণ বদলালেও শিক্ষার্থীর অগ্রগতি থাকে।")}</p></Card>
        </div>
      </div>
    </div>
  );
}
