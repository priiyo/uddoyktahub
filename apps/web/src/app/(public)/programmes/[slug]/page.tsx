"use client";
import { AfterHydration } from "@/components/shared/after-hydration";
import Loading from "./loading";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { BookOpen, CalendarDays, CheckCircle2, ChevronDown, Clock, FileQuestion, Globe2, MapPin, PenLine, PlayCircle, Radio, Star, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useHub } from "@/hooks/use-hub";
import { useSession } from "@/hooks/use-session";
import { Cover } from "@/components/shared/cards";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty";
import { RadioCards } from "@/components/ui/form";
import { PaymentSimulator } from "@/components/shared/payment-simulator";
import { toast } from "@/components/ui/toast";
import { enrol, lessonsOf, recordCoursePayment, resumeLesson } from "@/services/academy";
import { cn } from "@/lib/utils";
import { cohortHeadcount, cohortMode, openBatchBlock } from "@/lib/cohort";
import { CohortModeTag, useVenue } from "@/components/academy/cohort-mode";

const KIND_ICON = { video: PlayCircle, reading: BookOpen, quiz: FileQuestion, assignment: PenLine, live: Radio };

function CourseDetailInner() {
  const hub = useHub();
  const { slug } = useParams<{ slug: string }>();
  const { tx, L, bdt, num, dec, date, lang } = useI18n();
  const router = useRouter();
  const st = useApp();
  const { user, role, memberships } = useSession();
  const c = st.courses.find((x) => x.slug === slug);
  const [openMod, setOpenMod] = useState<string | null>(c?.modules[0]?.id ?? null);
  const [dlg, setDlg] = useState(false);
  const [mode, setMode] = useState<string>("self");
  const [paying, setPaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const venue = useVenue();
  if (!c) return <div className="mx-auto max-w-3xl px-4 py-20"><EmptyState kind="search" title={tx("Course not found", "কোর্স পাওয়া যায়নি")} action={<Link href={hub.courses}><Button>{tx("Back to catalogue", "ক্যাটালগে ফিরুন")}</Button></Link>} /></div>;
  const trainer = st.users.find((u) => u.id === c.trainerId);
  const lessons = lessonsOf(c);
  const mins = lessons.reduce((a, l) => a + l.minutes, 0);
  const cohorts = st.cohorts.filter((h) => h.courseId === c.id && h.status !== "completed");
  const myOrgs = memberships.map((m) => m.orgId);
  const offlineNext = cohorts.find((h) => h.open && cohortMode(h) !== "online");
  const enr = user ? st.enrollments.find((e) => e.userId === user.id && e.courseId === c.id && e.status !== "withdrawn") : undefined;
  const fb = st.courseFeedback.filter((f) => f.courseId === c.id);

  async function go() {
    if (!user) return router.push(`/login?next=/programmes/${c!.slug}`);
    if (role !== "ENT") return toast.info(tx("Switch to your Entrepreneur / learner workspace to enrol", "ভর্তি হতে উদ্যোক্তা / শিক্ষার্থী ওয়ার্কস্পেসে যান"));
    const picked = st.cohorts.find((h) => h.id === mode);
    if ((mode === "self" || picked?.open) && c!.price > 0) return setPaying(true);
    setBusy(true);
    const e = await enrol(user.id, c!.id, mode === "self" ? undefined : mode);
    setBusy(false);
    setDlg(false);
    toast.success(e.status === "waitlist" ? tx("Added to the waitlist", "অপেক্ষা তালিকায় যোগ হয়েছে") : tx("You're enrolled!", "ভর্তি সম্পন্ন!"), L(c!.title));
    if (e.status !== "waitlist") router.push(`/app/learn/${c!.id}/${lessons[0].id}`);
  }

  return (
    <div>
      <section className="border-b border-line">
        <div className="mx-auto grid grid-cols-1 max-w-[1240px] gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <nav className="mb-4 text-[12.5px] text-ink-500"><Link href={hub.courses} className="hover:text-ink-900">{tx("Academy", "একাডেমি")}</Link> / <span className="text-ink-700">{L(c.title)}</span></nav>
            <h1 className="text-[30px] leading-tight font-semibold tracking-[-0.03em] sm:text-[36px]">{L(c.title)}</h1>
            <p className="mt-3 text-[16px] text-ink-600">{L(c.summary)}</p>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[13.5px] text-ink-600">
              {c.rating > 0 && <span className="flex items-center gap-1.5"><Star className="h-4 w-4 fill-gold-400 text-gold-400" /><b className="text-ink-900">{dec(c.rating)}</b></span>}
              <span className="flex items-center gap-1.5"><Users className="h-4 w-4" />{num(c.learners)} {tx("learners", "শিক্ষার্থী")}</span>
              <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" />{tx(`${c.hours} hours total`, `মোট ${num(c.hours)} ঘণ্টা`)}</span>
              <span className="flex items-center gap-1.5"><Globe2 className="h-4 w-4" />{c.language === "both" ? "বাংলা + English" : c.language === "bn" ? "বাংলা" : "English"}</span>
              <span>{tx("Version", "সংস্করণ")} {num(c.version)} · {tx("updated", "হালনাগাদ")} {date(c.updatedAt)}</span>
            </div>
            {trainer && (
              <div className="mt-6 flex items-center gap-3">
                <Avatar src={trainer.photo} name={trainer.name} hue={trainer.avatarHue} size={40} />
                <div><p className="text-[13.5px] font-semibold">{lang === "bn" ? trainer.nameBn : trainer.name}</p><p className="text-[12.5px] text-ink-500">{L(trainer.headline)}</p></div>
              </div>
            )}
          </div>
          <Card className="overflow-hidden lg:sticky lg:top-24 lg:self-start">
            <Cover hue={c.hue} seed={c.id.length * 3} photoId={c.id} src={c.cover} width={600} className="h-40" />
            <div className="p-5">
              <p className="text-[26px] font-semibold tabular">{c.price ? bdt(c.price) : tx("Free", "বিনামূল্যে")}</p>
              <p className="text-[12.5px] text-ink-500">{tx("or free through a sponsored cohort", "অথবা স্পনসরকৃত ব্যাচে বিনামূল্যে")}</p>
              {offlineNext && <a href="#batches" className="mt-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-gold-700 hover:underline"><MapPin className="h-3.5 w-3.5 shrink-0" />{tx("Offline batch", "অফলাইন ব্যাচ")}: {venue(offlineNext)} · {date(offlineNext.startDate)}</a>}
              {enr ? (
                <Link href={`/app/learn/${c.id}/${resumeLesson(c, enr.completedLessons).id}`}><Button size="lg" className="mt-4 w-full">{enr.status === "waitlist" ? tx("On waitlist", "অপেক্ষা তালিকায়") : tx("Continue learning", "শেখা চালিয়ে যান")}</Button></Link>
              ) : (
                <Button size="lg" className="mt-4 w-full" onClick={() => (user ? setDlg(true) : router.push(`/login?next=/programmes/${c.slug}`))}>{tx("Enrol now", "এখনই ভর্তি হোন")}</Button>
              )}
              <ul className="mt-5 space-y-2 text-[13px] text-ink-600">
                {c.outcomes.map((o, i) => <li key={i} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />{L(o)}</li>)}
              </ul>
            </div>
          </Card>
        </div>
      </section>

      <div className="mx-auto grid grid-cols-1 max-w-[1240px] gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="text-[20px] font-semibold">{tx("Curriculum", "পাঠ্যক্রম")}</h2>
          <p className="mt-1 text-[13px] text-ink-500">{tx(`${c.modules.length} modules · ${lessons.length} lessons · ${Math.round(mins / 60 * 10) / 10} hrs recorded, the other ${Math.max(0, Math.round((c.hours - mins / 60) * 10) / 10)} hrs are live sessions and practice`, `${num(c.modules.length)}টি মডিউল · ${num(lessons.length)}টি পাঠ · ${dec(Math.round(mins / 60 * 10) / 10)} ঘণ্টা রেকর্ড করা, বাকি ${dec(Math.max(0, Math.round((c.hours - mins / 60) * 10) / 10))} ঘণ্টা লাইভ সেশন ও অনুশীলন`)}</p>
          <div className="mt-4 overflow-hidden rounded-lg border border-line bg-surface">
            {c.modules.map((m, mi) => (
              <div key={m.id} className={cn(mi > 0 && "border-t border-line")}>
                <button onClick={() => setOpenMod(openMod === m.id ? null : m.id)} aria-expanded={openMod === m.id} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-ink-50/60">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-50 text-[12px] font-semibold text-brand-700 tabular">{num(mi + 1)}</span>
                  <span className="flex-1 text-[14px] font-semibold">{L(m.title)}</span>
                  <span className="text-[12px] text-ink-400">{num(m.lessons.length)} {tx("lessons", "পাঠ")}</span>
                  <ChevronDown className={cn("h-4 w-4 text-ink-400 transition-transform", openMod === m.id && "rotate-180")} />
                </button>
                <AnimatePresence initial={false}>
                  {openMod === m.id && (
                    <motion.ul initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                      {m.lessons.map((l) => {
                        const I = KIND_ICON[l.kind];
                        return <li key={l.id} className="flex items-center gap-3 border-t border-line/60 px-4 py-2.5 pl-14 text-[13px]"><I className="h-4 w-4 text-ink-400" /><span className="flex-1">{L(l.title)}</span><span className="text-ink-400 tabular">{num(l.minutes)} {tx("min", "মিনিট")}</span></li>;
                      })}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
          {fb.length > 0 && (
            <div className="mt-8">
              <h2 className="text-[18px] font-semibold">{tx("Learner feedback", "শিক্ষার্থীর মতামত")}</h2>
              <ul className="mt-3 space-y-3">{fb.map((f) => <li key={f.id} className="rounded-lg border border-line bg-surface p-4 text-[13.5px]"><div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={cn("h-3.5 w-3.5", i < f.rating ? "fill-gold-400 text-gold-400" : "text-ink-200")} />)}</div><p className="mt-1.5 text-ink-700">{f.text}</p></li>)}</ul>
            </div>
          )}
        </div>
        <div id="batches" className="scroll-mt-24">
          <h2 className="text-[20px] font-semibold">{tx("Cohorts", "ব্যাচ")}</h2>
          <div className="mt-4 space-y-3">
            {cohorts.length === 0 && <p className="text-[13px] text-ink-500">{tx("No cohorts scheduled. You can learn self-paced.", "কোনো ব্যাচ নির্ধারিত নেই। নিজের গতিতে শিখতে পারেন।")}</p>}
            {cohorts.map((h) => {
              const org = st.orgs.find((o) => o.id === h.orgId)!;
              const seats = cohortHeadcount(h, st.enrollments);
              return (
                <Card key={h.id} className="p-4">
                  <div className="flex items-start justify-between gap-3"><p className="text-[14px] font-semibold">{L(h.name)}</p><CohortModeTag c={h} className="shrink-0" /></div>
                  <p className="mt-1 text-[12.5px] text-ink-500">{h.status === "running" ? tx("Running now", "এখন চলছে") : tx("Upcoming", "আসন্ন")} · {h.open ? tx("Open to all", "সবার জন্য খোলা") : L(org.name)}</p>
                  <div className="mt-3 space-y-1.5 text-[12.5px] text-ink-600">
                    <p className="flex items-center gap-2"><CalendarDays className="h-3.5 w-3.5" />{date(h.startDate)} – {date(h.endDate)} · {L(h.schedule)}</p>
                    <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 shrink-0" />{venue(h)}</p>
                    <p className="flex items-center gap-2"><Users className="h-3.5 w-3.5" />{num(seats)}/{num(h.capacity)} {tx("seats taken", "আসন পূর্ণ")}</p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </div>

      <Dialog open={dlg} onOpenChange={(v) => { setDlg(v); if (!v) setPaying(false); }} title={paying ? tx("Pay for course", "কোর্সের ফি পরিশোধ") : tx("How would you like to join?", "কীভাবে যোগ দিতে চান?")} description={L(c.title)}>
        {paying ? (
          <PaymentSimulator amount={c.price} onCancel={() => setPaying(false)} onResult={async (m, o) => {
            await recordCoursePayment(user!.id, c.id, m, o, mode === "self" ? undefined : mode);
            if (o === "succeeded") { toast.success(tx("Enrolled after verified payment", "যাচাইকৃত পেমেন্টের পর ভর্তি সম্পন্ন"), undefined, true); setTimeout(() => router.push(`/app/learn/${c.id}/${lessons[0].id}`), 900); }
          }} />
        ) : (
          <div className="space-y-4">
            <RadioCards name="mode" value={mode} onChange={setMode} columns={1} options={[
              { value: "self", label: tx("Self-paced", "নিজের গতিতে"), description: c.price ? `${bdt(c.price)} · ${tx("pay once, learn any time", "একবার পরিশোধ, যেকোনো সময় শিখুন")}` : tx("Free", "বিনামূল্যে") },
              ...cohorts.map((h) => {
                if (h.open) {
                  const block = openBatchBlock(h, st.enrollments);
                  return { value: h.id, label: <span className="inline-flex flex-wrap items-center gap-1.5">{L(h.name)}<CohortModeTag c={h} /></span>, description: block === "full" ? tx("Batch full", "ব্যাচ পূর্ণ") : block === "closed" ? tx("Enrolment closed", "ভর্তি বন্ধ") : `${c.price ? bdt(c.price) : tx("Free", "বিনামূল্যে")} · ${date(h.startDate)} · ${venue(h)}`, disabled: !!block };
                }
                const eligible = myOrgs.includes(h.orgId);
                return { value: h.id, label: `${L(h.name)} · ${tx("sponsored", "স্পনসরকৃত")}`, description: eligible ? tx(`No charge · ${L(st.orgs.find((o) => o.id === h.orgId)!.name)} programme member`, `কোনো ফি নেই · ${L(st.orgs.find((o) => o.id === h.orgId)!.name)} কর্মসূচির সদস্য`) : tx("Only for members of the sponsoring organization", "শুধু স্পনসর প্রতিষ্ঠানের সদস্যদের জন্য"), disabled: !eligible };
              }),
            ]} />
            <Button size="lg" className="w-full" loading={busy} onClick={go}>{(mode === "self" || cohorts.find((h) => h.id === mode)?.open) && c.price ? tx("Continue to payment", "পেমেন্টে যান") : tx("Confirm enrolment", "ভর্তি নিশ্চিত করুন")}</Button>
          </div>
        )}
      </Dialog>
    </div>
  );
}

export default function CourseDetail() {
  return <AfterHydration fallback={<Loading />}><CourseDetailInner /></AfterHydration>;
}
