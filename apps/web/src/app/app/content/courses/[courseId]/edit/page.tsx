"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, Reorder, motion } from "motion/react";
import { ArrowDown, ArrowUp, ArrowUpRight, Check, CircleCheckBig, PencilLine, Users, X, Clock, GripVertical, History, Lock, MessageSquareWarning, Plus, Save, Send, Trash2, Undo2, UploadCloud } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { CoverPicker, LiveEditor, VideoPicker, fmtDur } from "@/components/academy/lesson-media";
import { ChevronDown, Radio, Video as VideoIcon } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { canEditCourse } from "@/lib/access";
import { toast } from "@/components/ui/toast";
import { audit, notify } from "@/services/core";
import { lessonsOf } from "@/services/academy";
import { uid } from "@/lib/utils";
import type { Course, Lesson } from "@/data/types";

/** L-20 Course editor: bilingual metadata, modules and lessons, draft → review → publish with versioning (FR-LMS-001/002/003). */
export default function CourseEditor() {
  const { courseId } = useParams<{ courseId: string }>();
  const { tx, L, num, date } = useI18n();
  const { role, user, session } = useSession();
  const who = { userId: user?.id, role, orgId: session.orgId };
  const st = useApp();
  const c = st.courses.find((x) => x.id === courseId);
  const [d, setD] = useState<Course | null>(c ? structuredClone(c) : null);
  const [dirty, setDirty] = useState(false);
  const [askChanges, setAskChanges] = useState(false);
  const [editing, setEditing] = useState(false);
  const [openL, setOpenL] = useState<string | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => { if (c && !d) setD(structuredClone(c)); }, [c, d]);
  if (!c || !d) return <EmptyState title={tx("Course not found", "কোর্স পাওয়া যায়নি")} />;
  if (!canEditCourse(st, courseId, who)) return <EmptyState kind="lock" title={tx("Course not found", "কোর্স পাওয়া যায়নি")} body={tx("You can only edit courses you teach.", "শুধু নিজের কোর্স সম্পাদনা করতে পারবেন।")} />;
  const waiting = role !== "ADM" && d.status === "review";
  const live = d.status === "published" && !editing;
  const ro = role === "AUD" || waiting || live;
  const author = c.trainerId;
  const up = (p: Partial<Course>) => { setD({ ...d, ...p }); setDirty(true); };
  const setMod = (mi: number, p: Partial<Course["modules"][number]>) => up({ modules: d.modules.map((m, i) => (i === mi ? { ...m, ...p } : m)) });
  const setLesson = (mi: number, li: number, p: Partial<Lesson>) => setMod(mi, { lessons: d.modules[mi].lessons.map((l, i) => (i === li ? { ...l, ...p } : l)) });
  function save(status?: Course["status"]) {
    if (!d!.title.en.trim() || !d!.title.bn.trim()) return toast.error(tx("Both English and Bangla titles are required", "ইংরেজি ও বাংলা দুই শিরোনামই প্রয়োজন"));
    const publishing = status === "published";
    const now = new Date().toISOString();
    const next: Course = { ...d!, status: status ?? d!.status, updatedAt: now, version: publishing ? d!.version + 1 : d!.version, ...(status === "review" ? { submittedAt: now, reviewNote: undefined } : {}), ...(publishing ? { reviewNote: undefined, liveVersion: d!.version + 1, publishedAt: now, publishedBy: st.session.userId! } : { liveVersion: d!.liveVersion ?? (c!.status === "published" ? c!.version : undefined) }) };
    st.patch("courses", c!.id, next);
    if (publishing) st.add("courseVersions", { id: uid("cv"), courseId: c!.id, version: next.version, note: tx("Published from editor", "এডিটর থেকে প্রকাশিত"), by: st.session.userId!, at: next.updatedAt, status: "published", lessons: lessonsOf(next).length });
    audit(publishing ? "course.publish" : status === "review" ? "course.submit_review" : "course.save", "course", c!.id, { detail: `v${next.version}` });
    if (status === "review") st.users.filter((u) => st.memberships.some((m) => m.userId === u.id && m.roles.includes("ADM"))).forEach((u) => notify(u.id, { en: "Course submitted for review", bn: "কোর্স পর্যালোচনায় জমা" }, next.title, "system", `/app/content/courses/${c!.id}/edit`));
    if (publishing && author !== st.session.userId) notify(author, { en: "Your course is approved and live", bn: "আপনার কোর্স অনুমোদিত ও প্রকাশিত" }, next.title, "system", `/app/content/courses/${c!.id}/edit`);
    setD(next); setDirty(false); setEditing(false);
    toast.success(publishing ? tx(`Published as version ${next.version}`, `সংস্করণ ${num(next.version)} হিসেবে প্রকাশিত`) : status === "review" ? tx("Submitted for review", "পর্যালোচনায় জমা হয়েছে") : tx("Draft saved", "খসড়া সংরক্ষিত"));
  }
  function withdraw() {
    const next: Course = { ...d!, status: "draft", updatedAt: new Date().toISOString() };
    st.patch("courses", c!.id, next); setD(next);
    audit("course.withdraw_review", "course", c!.id, {});
    toast.info(tx("Withdrawn. You can edit again.", "ফিরিয়ে নেওয়া হয়েছে। আবার সম্পাদনা করতে পারবেন।"));
  }
  function requestChanges() {
    const next: Course = { ...d!, status: "changes", reviewNote: note.trim(), updatedAt: new Date().toISOString() };
    st.patch("courses", c!.id, next); setD(next);
    audit("course.request_changes", "course", c!.id, { detail: note.trim() });
    notify(author, { en: "Changes requested on your course", bn: "আপনার কোর্সে পরিবর্তন চাওয়া হয়েছে" }, next.title, "system", `/app/content/courses/${c!.id}/edit`);
    setAskChanges(false); setNote("");
    toast.success(tx("Sent back to the trainer", "প্রশিক্ষকের কাছে ফেরত পাঠানো হয়েছে"));
  }
  const reviewing = role === "ADM" && d.status === "review";
  return (
    <div>
      <PageHeader crumbs={[{ label: tx("Content", "কনটেন্ট"), href: "/app/content" }, { label: L(d.title) }]} title={L(d.title)} meta={<><StatusBadge status={d.status} /><span className="text-[12.5px] text-ink-500">v{num(d.version)}</span>{dirty && <span className="text-[12.5px] font-medium text-gold-700">● {tx("Unsaved changes", "অসংরক্ষিত পরিবর্তন")}</span>}</>}
        actions={role !== "AUD" && <>
          <Link href={`/app/content/courses/${c.id}/versions`}><Button variant="ghost"><History className="h-4 w-4" />{tx("Versions", "সংস্করণ")}</Button></Link>
          {live ? <>
            <Link href={`/app/courses/${c.slug}`} target="_blank"><Button variant="secondary"><ArrowUpRight className="h-4 w-4" />{tx("View live page", "লাইভ পেজ দেখুন")}</Button></Link>
            <Button onClick={() => setEditing(true)}><PencilLine className="h-4 w-4" />{tx("Edit as new version", "নতুন সংস্করণ সম্পাদনা")}</Button>
          </> : waiting ? <Button variant="secondary" onClick={withdraw}><Undo2 className="h-4 w-4" />{tx("Withdraw to edit", "ফিরিয়ে নিয়ে সম্পাদনা")}</Button>
          : reviewing ? <>
            <Button variant="secondary" onClick={() => setAskChanges(true)}><MessageSquareWarning className="h-4 w-4" />{tx("Request changes", "পরিবর্তন চান")}</Button>
            <Button onClick={() => save("published")}><Check className="h-4 w-4" />{tx("Approve & publish", "অনুমোদন ও প্রকাশ")}</Button>
          </> : <>
            {editing && <Button variant="ghost" onClick={() => { setD(structuredClone(c)); setEditing(false); setDirty(false); }}><X className="h-4 w-4" />{tx("Cancel", "বাতিল")}</Button>}
            <Button variant="secondary" onClick={() => save()}><Save className="h-4 w-4" />{tx("Save draft", "খসড়া সংরক্ষণ")}</Button>
            {role === "ADM" ? <Button onClick={() => save("published")}><UploadCloud className="h-4 w-4" />{tx("Publish", "প্রকাশ")}</Button> : <Button onClick={() => save("review")}><Send className="h-4 w-4" />{d.status === "changes" ? tx("Submit again", "আবার জমা দিন") : tx("Submit for review", "পর্যালোচনায় জমা")}</Button>}
          </>}
        </>} />
      {live && <LiveBanner course={d} />}
      {editing && <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-info-600/20 bg-info-50 px-4 py-3 text-[13px] text-info-700"><PencilLine className="h-4 w-4 shrink-0" />{tx(`You are editing a new version. Learners keep seeing v${d.version} until it is approved.`, `আপনি নতুন সংস্করণ সম্পাদনা করছেন। অনুমোদন না হওয়া পর্যন্ত শিক্ষার্থীরা v${d.version} দেখবেন।`)}</div>}
      <ReviewTracker course={d} admin={role === "ADM"} />
      <Dialog open={askChanges} onOpenChange={setAskChanges} title={tx("Request changes", "পরিবর্তন চান")} footer={<Button disabled={note.trim().length < 5} onClick={requestChanges}><Send className="h-4 w-4" />{tx("Send to trainer", "প্রশিক্ষককে পাঠান")}</Button>}>
        <Field label={tx("What should the trainer fix?", "প্রশিক্ষক কী ঠিক করবেন?")} htmlFor="rn"><Textarea id="rn" rows={4} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      </Dialog>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card>
            <CardHeader title={tx("Course details", "কোর্সের বিবরণ")} />
            <div className="grid grid-cols-1 gap-4 px-5 pb-5 sm:grid-cols-2">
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
                          <Input aria-label={tx("Minutes", "মিনিট")} disabled={ro} className="h-8 w-16" inputMode="numeric" value={l.minutes} onChange={(e) => setLesson(mi, li, { minutes: Math.max(0, Math.round(Number(e.target.value)) || 0) })} />
                          {(l.kind === "video" || l.kind === "live") && (
                            <button type="button" onClick={() => setOpenL(openL === l.id ? null : l.id)} aria-expanded={openL === l.id}
                              className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium transition-colors ${l.kind === "video" ? (l.video ? "bg-success-50 text-success-700" : "bg-gold-50 text-gold-700") : l.live?.link ? "bg-[#fdecea] text-[#b4412f]" : "bg-gold-50 text-gold-700"}`}>
                              {l.kind === "video" ? <VideoIcon className="h-3.5 w-3.5" /> : <Radio className="h-3.5 w-3.5" />}
                              {l.kind === "video" ? (l.video ? fmtDur(l.video.seconds) : tx("Add video", "ভিডিও দিন")) : l.live?.link ? date(l.live.at, "short") : tx("Schedule", "সময় দিন")}
                              <ChevronDown className={`h-3 w-3 transition-transform ${openL === l.id ? "rotate-180" : ""}`} />
                            </button>
                          )}
                          {!ro && <span className="flex">
                            <Button size="icon-sm" variant="ghost" aria-label={tx("Move up", "উপরে")} disabled={li === 0} onClick={() => { const ls = [...m.lessons]; [ls[li - 1], ls[li]] = [ls[li], ls[li - 1]]; setMod(mi, { lessons: ls }); }}><ArrowUp className="h-3.5 w-3.5" /></Button>
                            <Button size="icon-sm" variant="ghost" aria-label={tx("Move down", "নিচে")} disabled={li === m.lessons.length - 1} onClick={() => { const ls = [...m.lessons]; [ls[li + 1], ls[li]] = [ls[li], ls[li + 1]]; setMod(mi, { lessons: ls }); }}><ArrowDown className="h-3.5 w-3.5" /></Button>
                            <Button size="icon-sm" variant="danger-ghost" aria-label={tx("Delete lesson", "পাঠ মুছুন")} onClick={() => setMod(mi, { lessons: m.lessons.filter((_, i) => i !== li) })}><Trash2 className="h-3.5 w-3.5" /></Button>
                          </span>}
                          {openL === l.id && (l.kind === "video" || l.kind === "live") && (
                            <div className="w-full pt-1 pb-1">
                              {l.kind === "video"
                                ? <VideoPicker hue={d.hue} disabled={ro} value={l.video} onChange={(v) => setLesson(mi, li, { video: v, ...(v ? { minutes: Math.max(1, Math.round(v.seconds / 60)) } : {}) })} />
                                : <div className="space-y-2">
                                    <LiveEditor disabled={ro} value={l.live} onChange={(v) => setLesson(mi, li, { live: v, minutes: v.minutes })} />
                                    {l.live && new Date(l.live.at).getTime() < Date.now() && !ro && (
                                      <div className="rounded-xl border border-dashed border-line p-3">
                                        <p className="mb-2 text-[12.5px] font-medium text-ink-800">{tx("Class is over? Attach the recording and this becomes a video lesson.", "ক্লাস শেষ? রেকর্ডিং দিন, এটি ভিডিও পাঠ হয়ে যাবে।")}</p>
                                        <VideoPicker hue={d.hue} onChange={(v) => v && setLesson(mi, li, { kind: "video", video: { ...v, fromLive: true }, minutes: Math.max(1, Math.round(v.seconds / 60)) })} />
                                      </div>
                                    )}
                                  </div>}
                            </div>
                          )}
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
            <p className="mb-3 text-[13.5px] font-semibold text-ink-900">{tx("Course cover", "কোর্স কভার")}</p>
            <CoverPicker hue={d.hue} title={L(d.title)} value={d.cover} disabled={ro} onChange={(v) => up({ cover: v })} />
          </Card>
          <Card className="p-5">
            <p className="mb-3 text-[13.5px] font-semibold text-ink-900">{tx("Settings", "সেটিংস")}</p>
            <div className="space-y-3">
              <Field label={tx("Level", "স্তর")}><Select disabled={ro} value={d.level} onChange={(e) => up({ level: e.target.value as Course["level"] })}>{["beginner", "intermediate", "advanced"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
              <Field label={tx("Category", "বিভাগ")}><Select disabled={ro} value={d.category} onChange={(e) => up({ category: e.target.value as Course["category"] })}>{["business", "digital", "finance", "marketing", "craft", "agri"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
              <Field label={tx("Self-paced price (BDT)", "স্ব-গতির মূল্য (টাকা)")} hint={tx("FS range ৳1,500–8,000 (sample). 0 = sponsored only.", "FS সীমা ৳১,৫০০–৮,০০০ (নমুনা)। ০ = শুধু স্পনসরড।")}><Input disabled={ro} inputMode="numeric" value={d.price} onChange={(e) => up({ price: Math.max(0, Math.round(Number(e.target.value)) || 0) })} /></Field>
              <Field label={tx("Teaching language", "শিক্ষার ভাষা")}><Select disabled={ro} value={d.language} onChange={(e) => up({ language: e.target.value as Course["language"] })}><option value="both">Bangla + English</option><option value="bn">Bangla</option><option value="en">English</option></Select></Field>
            </div>
          </Card>
          <Card className="p-5 text-[12.5px] text-ink-600"><p className="font-semibold text-ink-900">{tx("Publishing workflow", "প্রকাশ প্রক্রিয়া")}</p><ol className="mt-2 list-decimal space-y-1 pl-4"><li>{tx("Trainer saves a draft", "প্রশিক্ষক খসড়া সংরক্ষণ করেন")}</li><li>{tx("Trainer submits for review", "প্রশিক্ষক পর্যালোচনায় জমা দেন")}</li><li>{tx("Admin publishes; a new version is recorded", "অ্যাডমিন প্রকাশ করেন; নতুন সংস্করণ রেকর্ড হয়")}</li></ol><p className="mt-2 text-ink-400">{tx("Enrolled learners keep their progress across versions.", "সংস্করণ বদলালেও শিক্ষার্থীর অগ্রগতি থাকে।")}</p></Card>
        </div>
      </div>
    </div>
  );
}

/** Status strip for the review step: Submitted → Admin review → Published (or Changes requested). */
function ReviewTracker({ course, admin }: { course: Course; admin: boolean }) {
  const { tx, dateTime } = useI18n();
  if (course.status !== "review" && course.status !== "changes") return null;
  const changes = course.status === "changes";
  const steps = [
    { t: tx("Submitted", "জমা দেওয়া হয়েছে"), s: course.submittedAt ? dateTime(course.submittedAt) : "", done: true },
    { t: tx("Admin review", "অ্যাডমিন পর্যালোচনা"), s: changes ? tx("Reviewed", "পর্যালোচিত") : tx("In progress", "চলছে"), done: changes, now: !changes },
    { t: changes ? tx("Changes requested", "পরিবর্তন চাওয়া হয়েছে") : tx("Published", "প্রকাশিত"), s: changes ? tx("Your turn", "এবার আপনার পালা") : tx("After approval", "অনুমোদনের পর"), warn: changes },
  ];
  return (
    <div className={`mb-5 overflow-hidden rounded-[20px] border ${changes ? "border-warning-600/25 bg-warning-50" : "border-black/[0.06] bg-night-900 text-white"}`}>
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-6">
        <div className="flex min-w-0 items-start gap-3 sm:w-[300px] sm:shrink-0">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${changes ? "bg-warning-600/15 text-warning-700" : "bg-white/10 text-lime-300"}`}>{changes ? <MessageSquareWarning className="h-5 w-5" /> : admin ? <Clock className="h-5 w-5" /> : <Lock className="h-5 w-5" />}</span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold">{changes ? tx("Admin asked for changes", "অ্যাডমিন পরিবর্তন চেয়েছেন") : admin ? tx("Waiting for your decision", "আপনার সিদ্ধান্তের অপেক্ষায়") : tx("Waiting for admin approval", "অ্যাডমিন অনুমোদনের অপেক্ষায়")}</p>
            <p className={`mt-0.5 text-[12.5px] ${changes ? "text-ink-600" : "text-white/60"}`}>{changes ? tx("Fix the points below, then submit again.", "নিচের বিষয়গুলো ঠিক করে আবার জমা দিন।") : admin ? tx("Approve to publish, or send it back with a note.", "প্রকাশ করতে অনুমোদন দিন, অথবা নোটসহ ফেরত পাঠান।") : tx("The course is locked while it is reviewed. Withdraw it if you need to edit.", "পর্যালোচনার সময় কোর্সটি লক থাকে। সম্পাদনা করতে চাইলে ফিরিয়ে নিন।")}</p>
          </div>
        </div>
        <ol className="flex flex-1 items-start">
          {steps.map((x, i) => (
            <li key={i} className="flex min-w-0 flex-1 items-start">
              <div className="flex min-w-0 flex-col items-center text-center">
                <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-semibold ${x.done ? (changes ? "bg-success-600 text-white" : "bg-lime-300 text-night-900") : x.warn ? "bg-warning-600 text-white" : x.now ? "bg-white text-night-900 ring-4 ring-white/15" : changes ? "bg-ink-100 text-ink-500" : "bg-white/10 text-white/50"}`}>
                  {x.done ? <Check className="h-3.5 w-3.5" /> : x.now ? <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.6, repeat: Infinity }} className="h-2 w-2 rounded-full bg-night-900" /> : i + 1}
                </span>
                <span className="mt-1.5 text-[12px] font-medium leading-tight">{x.t}</span>
                {x.s && <span className={`text-[11px] leading-tight ${changes ? "text-ink-500" : "text-white/50"}`}>{x.s}</span>}
              </div>
              {i < steps.length - 1 && <span className={`mx-1 mt-3.5 h-0.5 flex-1 rounded-full ${x.done ? (changes ? "bg-success-600/50" : "bg-lime-300/60") : changes ? "bg-ink-100" : "bg-white/15"}`} />}
            </li>
          ))}
        </ol>
      </div>
      {(course.liveVersion ?? 0) > 0 && <div className={`border-t px-5 py-2.5 text-[12.5px] ${changes ? "border-warning-600/15 text-ink-600" : "border-white/10 text-white/60"}`}>{tx(`v${course.liveVersion} stays live for learners while this update is reviewed.`, `এই হালনাগাদ পর্যালোচনার সময় v${course.liveVersion} শিক্ষার্থীদের জন্য চালু থাকবে।`)}</div>}
      {changes && course.reviewNote && <div className="border-t border-warning-600/15 bg-white/60 px-5 py-3 text-[13px] text-ink-800"><span className="font-semibold">{tx("Admin note: ", "অ্যাডমিনের নোট: ")}</span>{course.reviewNote}</div>}
    </div>
  );
}

/** Shown once a course is approved: who approved it, when, and what learners now see. */
function LiveBanner({ course }: { course: Course }) {
  const { tx, num, dateTime } = useI18n();
  const st = useApp();
  const by = course.publishedBy ? st.users.find((u) => u.id === course.publishedBy)?.name : undefined;
  const enrolled = st.enrollments.filter((e) => e.courseId === course.id && e.status !== "withdrawn").length;
  const cohorts = st.cohorts.filter((h) => h.courseId === course.id).length;
  const lessons = lessonsOf(course).length;
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-5 overflow-hidden rounded-[20px] bg-night-900 text-white">
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime-300 text-night-900"><CircleCheckBig className="h-5 w-5" /></motion.span>
          <div className="min-w-0">
            <p className="text-[16px] font-semibold">{tx(`Live for learners · version ${course.version}`, `শিক্ষার্থীদের জন্য চালু · সংস্করণ ${num(course.version)}`)}</p>
            <p className="mt-0.5 text-[12.5px] text-white/60">{by ? tx(`Approved by ${by}`, `অনুমোদন: ${by}`) : tx("Approved", "অনুমোদিত")} · {dateTime(course.publishedAt ?? course.updatedAt)} · {tx("Shown in the course catalogue", "কোর্স তালিকায় দেখা যাচ্ছে")}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:w-[330px]">
          {[[num(enrolled), tx("Enrolled", "ভর্তি"), Users], [num(cohorts), tx("Cohorts", "ব্যাচ"), Users], [num(lessons), tx("Lessons", "পাঠ"), Check]].map(([v, l], i) => (
            <div key={i} className="rounded-xl bg-white/[0.06] px-3 py-2.5"><p className="text-[18px] leading-none font-semibold tabular">{v as string}</p><p className="mt-1 text-[11px] text-white/55">{l as string}</p></div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
