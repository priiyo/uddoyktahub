"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@/components/ui/toast";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Search, SlidersHorizontal, Star, X } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useHub } from "@/hooks/use-hub";
import { useHydrated, useSession } from "@/hooks/use-session";
import { coursePct, resumeLesson, isLive } from "@/services/academy";
import { Cover } from "@/components/shared/cards";
import { Avatar } from "@/components/ui/avatar";
import { Select } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Course, User } from "@/data/types";
import { AcademyHero, CatalogueCard, ContinueCard, EASE, RunningCohortCard, useCats, useLevel } from "./catalogue-parts";
import { cohortHeadcount, cohortMode, openBatchBlock } from "@/lib/cohort";
import { OfflineBatchCard } from "./cohort-mode";

/** P-02 public course & programme catalogue (FR-LMS-001/002). */
export function Catalogue() {
  const { tx, L, num } = useI18n();
  const st = useApp();
  const hydrated = useHydrated();
  const { user } = useSession();
  const courses = st.courses.filter(isLive);
  const userById = (id: string) => st.users.find((u) => u.id === id);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  useEffect(() => { const c = new URLSearchParams(window.location.search).get("cat"); if (c) setCat(c); }, []);
  const [level, setLevel] = useState("");
  const [lang, setLang] = useState("");
  const [price, setPrice] = useState("");
  const [sort, setSort] = useState("popular");
  const catList = useCats();
  const saved = (hydrated && user ? st.savedCourses?.[user.id] : undefined) ?? [];
  const toggleSave = (id: string) => {
    if (!user) { toast.info(tx("Sign in to save courses", "কোর্স সংরক্ষণ করতে সাইন ইন করুন")); return; }
    const on = !saved.includes(id);
    st.setDb({ savedCourses: { ...(st.savedCourses ?? {}), [user.id]: on ? [...saved, id] : saved.filter((x) => x !== id) } });
    toast.success(on ? tx("Course saved", "কোর্স সংরক্ষিত") : tx("Removed from saved", "সংরক্ষিত থেকে সরানো হয়েছে"));
  };
  const gridRef = useRef<HTMLDivElement>(null);
  const goGrid = () => setTimeout(() => gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);

  const counts = useMemo(() => courses.reduce<Record<string, number>>((a, c) => ((a[c.category] = (a[c.category] ?? 0) + 1), a), {}), [courses]);
  const list = useMemo(() => {
    let r = courses.filter((c) => (!cat || c.category === cat) && (!level || c.level === level) && (!lang || c.language === lang || c.language === "both") && (!price || (price === "free" ? c.price === 0 : c.price > 0)));
    if (q) r = r.filter((c) => (c.title.en + c.title.bn + c.summary.en + c.summary.bn).toLowerCase().includes(q.toLowerCase()));
    return [...r].sort((a, b) => (sort === "popular" ? b.learners - a.learners : sort === "rating" ? b.rating - a.rating : a.price - b.price));
  }, [courses, q, cat, level, lang, price, sort]);
  const active = [cat, level, lang, price, q].filter(Boolean).length;

  // Cohorts: next planned one goes in the hero; running ones get their own row.
  const byStart = [...st.cohorts].sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate));
  const next = byStart.find((h) => h.status === "planned");
  const nextCourse = next && st.courses.find((c) => c.id === next.courseId);
  const seatsOf = (id: string) => { const h = st.cohorts.find((x) => x.id === id); return h ? cohortHeadcount(h, st.enrollments) : 0; };
  const running = byStart.filter((h) => h.status === "running").slice(0, 3);
  const offline = byStart.filter((h) => h.open && cohortMode(h) !== "online" && !openBatchBlock(h, st.enrollments));

  const mine = hydrated && user ? st.enrollments.filter((e) => e.userId === user.id && e.status === "active").slice(0, 3) : [];

  return (
    <div className="pb-20">
      <AcademyHero q={q} setQ={setQ} cat={cat} setCat={setCat} counts={counts} total={courses.length} next={next} nextCourse={nextCourse} trainer={next && userById(next.trainerId)} seats={next ? seatsOf(next.id) : 0} onGo={goGrid} />

      {mine.length > 0 && (
        <section className="mx-auto mt-12 max-w-[1240px] px-4 sm:px-6">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink-900 sm:text-[26px]">{tx("Continue learning", "শেখা চালিয়ে যান")}</h2>
            <Link href="/app/learn" className="shrink-0 text-[13px] font-semibold text-academy-600 hover:underline">{tx("My courses", "আমার কোর্স")}</Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {mine.map((e, i) => {
              const c = st.courses.find((x) => x.id === e.courseId)!;
              const next = resumeLesson(c, e.completedLessons);
              return <ContinueCard key={e.id} c={c} i={i} pct={coursePct(c, e.completedLessons)} nextTitle={L(next.title)} href={`/app/learn/${c.id}/${next.id}`} />;
            })}
          </div>
        </section>
      )}

      {offline.length > 0 && (
        <section className="mx-auto mt-14 max-w-[1240px] px-4 sm:px-6">
          <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-ink-900 sm:text-[34px]">{tx("Offline batches", "অফলাইন ব্যাচ")}</h2>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {offline.map((h) => <OfflineBatchCard key={h.id} c={h} course={st.courses.find((c) => c.id === h.courseId)!} seats={seatsOf(h.id)} />)}
          </div>
        </section>
      )}

      {running.length > 0 && (
        <section className="mx-auto mt-14 max-w-[1240px] px-4 sm:px-6">
          <div className="max-w-xl">
            <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-ink-900 sm:text-[34px]">{tx("Cohorts in session", "চলমান ব্যাচ")}</h2>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {running.map((h, i) => {
              const joined = st.enrollments.filter((e) => e.cohortId === h.id && e.status === "active").map((e) => userById(e.userId)).filter(Boolean) as User[];
              return <RunningCohortCard key={h.id} h={h} c={st.courses.find((c) => c.id === h.courseId)!} joined={joined} count={cohortHeadcount(h, st.enrollments)} i={i} />;
            })}
          </div>
        </section>
      )}

      <section ref={gridRef} className="mx-auto mt-16 max-w-[1240px] scroll-mt-24 px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-ink-900 sm:text-[34px]">{tx("All courses", "সব কোর্স")}</h2>
          <span className="flex items-center gap-1.5 text-[13px] text-ink-500"><SlidersHorizontal className="h-3.5 w-3.5" />{tx(`${list.length} of ${courses.length} courses`, `${num(courses.length)}টির মধ্যে ${num(list.length)}টি কোর্স`)}</span>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-2 rounded-2xl border border-black/[0.06] bg-surface p-2.5 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
          <label className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-line bg-surface px-3 focus-within:border-academy-600">
            <Search className="h-4 w-4 shrink-0 text-ink-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Search courses", "কোর্স খুঁজুন")} aria-label={tx("Search courses", "কোর্স খুঁজুন")} className="min-w-0 flex-1 bg-transparent text-[14px] outline-none" />
          </label>
          <Select value={level} onChange={(e) => setLevel(e.target.value)} aria-label={tx("Level", "স্তর")}><option value="">{tx("Any level", "যেকোনো স্তর")}</option><option value="beginner">{tx("Beginner", "প্রাথমিক")}</option><option value="intermediate">{tx("Intermediate", "মধ্যম")}</option><option value="advanced">{tx("Advanced", "উচ্চতর")}</option></Select>
          <Select value={lang} onChange={(e) => setLang(e.target.value)} aria-label={tx("Language", "ভাষা")}><option value="">{tx("Any language", "যেকোনো ভাষা")}</option><option value="bn">বাংলা</option><option value="en">English</option></Select>
          <Select value={price} onChange={(e) => setPrice(e.target.value)} aria-label={tx("Price", "মূল্য")}><option value="">{tx("Any price", "যেকোনো মূল্য")}</option><option value="free">{tx("Free", "বিনামূল্যে")}</option><option value="paid">{tx("Paid", "সশুল্ক")}</option></Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={tx("Sort", "সাজান")}><option value="popular">{tx("Most popular", "সবচেয়ে জনপ্রিয়")}</option><option value="rating">{tx("Top rated", "সর্বোচ্চ রেটিং")}</option><option value="price">{tx("Lowest price", "সর্বনিম্ন মূল্য")}</option></Select>
        </div>
        {active > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
            {q && <Chip onClear={() => setQ("")}>“{q}”</Chip>}
            {cat && <Chip onClear={() => setCat("")}>{catList.find(([k]) => k === cat)?.[1]}</Chip>}
            <Button size="xs" variant="ghost" onClick={() => { setQ(""); setCat(""); setLevel(""); setLang(""); setPrice(""); }}>{tx("Clear filters", "ফিল্টার মুছুন")}</Button>
          </div>
        )}
        {cat === "ai" && (
          <p data-testid="ai-track-note" className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-academy-50 px-3 py-2 text-[13px] text-ink-700">
            <span className="rounded-full bg-gold-300 px-2 py-0.5 text-[11px] font-semibold text-ink-900">{tx("Roadmap", "রোডম্যাপ")}</span>
            {tx(`AI-powered entrepreneurship track: ${counts.ai ?? 0} sample courses now, ${Math.max(0, 10 - (counts.ai ?? 0))} more planned.`, `এআই-চালিত উদ্যোক্তা ট্র্যাক: এখন ${num(counts.ai ?? 0)}টি নমুনা কোর্স, আরও ${num(Math.max(0, 10 - (counts.ai ?? 0)))}টি পরিকল্পিত।`)}
          </p>
        )}
        <motion.div layout className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.map((c) => (
              <motion.div key={c.id} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.25 }} className="min-w-0">
                <CatalogueCard c={c} trainer={userById(c.trainerId)} saved={saved.includes(c.id)} onSave={() => toggleSave(c.id)} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
        {list.length === 0 && <EmptyState kind="search" title={tx("No courses match", "কোনো কোর্স মেলেনি")} body={tx("Try removing a filter.", "একটি ফিল্টার সরিয়ে দেখুন।")} />}
      </section>

      <LearningPath courses={courses} />
      <Trainers courses={courses} users={st.users} cohortsLed={(id) => st.cohorts.filter((h) => h.trainerId === id).length} />
    </div>
  );
}

function Chip({ children, onClear }: { children: React.ReactNode; onClear: () => void }) {
  return <span className="inline-flex items-center gap-1 rounded-full bg-academy-50 py-1 pr-1 pl-2.5 font-medium text-academy-600">{children}<button type="button" onClick={onClear} aria-label="Clear" className="rounded-full p-0.5 hover:bg-white"><X className="h-3 w-3" /></button></span>;
}

/* ───────────────────────── Learning path ───────────────────────── */

function LearningPath({ courses }: { courses: Course[] }) {
  const hub = useHub();
  const { tx, L, num } = useI18n();
  const reduce = useReducedMotion();
  const level = useLevel();
  const stages = [
    { key: "beginner", title: level("beginner"), line: tx("Find your customer and make a first sale.", "গ্রাহক খুঁজুন, প্রথম বিক্রি করুন।"), list: courses.filter((c) => c.level === "beginner") },
    { key: "intermediate", title: level("intermediate"), line: tx("Get the books, brand and pricing in order.", "হিসাব, ব্র্যান্ড আর দাম গুছিয়ে নিন।"), list: courses.filter((c) => c.level === "intermediate") },
    { key: "launch", title: tx("Launch", "চালু করুন"), line: tx("Capstone becomes a priced offer in Business Studio.", "ক্যাপস্টোন হয়ে ওঠে বিজনেস স্টুডিওতে দাম-সহ অফার।"), list: courses.filter((c) => c.level === "advanced") },
  ];
  return (
    <section className="mt-20 bg-[#eaf2ee] py-16">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <h2 className="max-w-3xl text-[26px] font-semibold tracking-[-0.02em] text-ink-900 sm:text-[34px]">{tx("Not sure where to begin?", "কোথা থেকে শুরু করবেন বুঝছেন না?")} <span className="font-display font-normal text-academy-600 italic">{tx("Follow the path.", "পথ ধরে এগোন।")}</span></h2>
        <div className="relative mt-10">
          {/* track (desktop: horizontal, mobile: vertical) */}
          <div className="absolute top-[18px] right-[16.6%] left-[16.6%] hidden h-[2px] bg-academy-600/15 md:block" aria-hidden>
            <motion.div className="h-full origin-left bg-academy-600" initial={{ scaleX: reduce ? 1 : 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 1.6, ease: EASE }} />
            {!reduce && <motion.span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime-300 shadow-[0_0_0_4px_rgba(200,241,105,0.35)]" animate={{ left: ["0%", "100%"] }} transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", repeatDelay: 0.6, delay: 1.6 }} />}
          </div>
          <div className="absolute top-2 bottom-2 left-[17px] w-[2px] bg-academy-600/15 md:hidden" aria-hidden>
            <motion.div className="w-full origin-top bg-academy-600" style={{ height: "100%" }} initial={{ scaleY: reduce ? 1 : 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 1.6, ease: EASE }} />
          </div>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-6">
            {stages.map((s, i) => (
              <motion.div key={s.key} initial={reduce ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ delay: 0.2 + i * 0.35, duration: 0.6, ease: EASE }} className="relative min-w-0 pl-12 md:pl-0 md:text-center">
                <span className={cn("absolute top-0 left-0 z-10 flex h-9 w-9 items-center justify-center rounded-full text-[14px] font-semibold md:relative md:mx-auto", i === 2 ? "bg-lime-300 text-night-900" : "bg-academy-600 text-white")}>{num(i + 1)}</span>
                <p className="text-[18px] font-semibold text-ink-900 md:mt-4">{s.title}</p>
                <p className="mx-auto mt-1 max-w-[300px] text-[13.5px] text-ink-600 md:mx-auto">{s.line}</p>
                <div className="mt-4 grid gap-2 text-left">
                  {s.list.map((c) => (
                    <Link key={c.id} href={`${hub.courses}/${c.slug}`} className="group flex items-center gap-3 rounded-xl bg-surface p-2 pr-3 ring-1 ring-black/[0.05] transition hover:ring-academy-600/40">
                      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg"><Cover hue={c.hue} photoId={c.id} src={c.cover} width={120} className="h-full w-full" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-1 text-[13.5px] font-semibold text-ink-900">{L(c.title)}</span>
                        <span className="text-[12px] text-ink-500">{num(c.hours)} {tx("hrs", "ঘণ্টা")}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-academy-600" />
                    </Link>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Trainers ───────────────────────── */

function Trainers({ courses, users, cohortsLed }: { courses: Course[]; users: User[]; cohortsLed: (id: string) => number }) {
  const hub = useHub();
  const { tx, L, num, dec, lang } = useI18n();
  const reduce = useReducedMotion();
  const ids = [...new Set(courses.map((c) => c.trainerId))];
  const trainers = ids.map((id) => users.find((u) => u.id === id)).filter(Boolean) as User[];
  return (
    <section className="mx-auto mt-16 max-w-[1240px] px-4 sm:px-6">
      <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-ink-900 sm:text-[34px]">{tx("Your trainers", "আপনার প্রশিক্ষক")}</h2>
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr_0.8fr]">
        {trainers.map((u, i) => {
          const theirs = courses.filter((c) => c.trainerId === u.id);
          const rated = theirs.filter((c) => c.rating > 0);
          const avg = rated.length ? rated.reduce((a, c) => a + c.rating, 0) / rated.length : 0;
          const learners = theirs.reduce((a, c) => a + c.learners, 0);
          return (
            <motion.div key={u.id} initial={reduce ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.6, ease: EASE }} whileHover={reduce ? undefined : { y: -4 }} className="min-w-0 rounded-[20px] border border-black/[0.06] bg-surface p-5">
              <div className="flex items-center gap-3">
                <Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={52} />
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-semibold text-ink-900">{lang === "bn" ? u.nameBn : u.name}</p>
                  <p className="truncate text-[12.5px] text-ink-500">{L(u.headline)} · {u.district}</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 border-y border-line py-3 text-center">
                <div><p className="text-[17px] font-semibold text-ink-900 tabular">{num(learners)}</p><p className="text-[11.5px] text-ink-500">{tx("learners", "শিক্ষার্থী")}</p></div>
                <div><p className="text-[17px] font-semibold text-ink-900 tabular">{num(cohortsLed(u.id))}</p><p className="text-[11.5px] text-ink-500">{tx("cohorts", "ব্যাচ")}</p></div>
                <div><p className="flex items-center justify-center gap-1 text-[17px] font-semibold text-ink-900 tabular">{avg ? dec(avg) : "–"}<Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" /></p><p className="text-[11.5px] text-ink-500">{tx("rating", "রেটিং")}</p></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {theirs.slice(0, 3).map((c) => <Link key={c.id} href={`${hub.courses}/${c.slug}`} className="line-clamp-1 max-w-full rounded-full bg-academy-50 px-2.5 py-1 text-[11.5px] font-medium text-academy-600 hover:bg-academy-600 hover:text-white">{L(c.title)}</Link>)}
                {theirs.length > 3 && <span className="rounded-full bg-ink-50 px-2.5 py-1 text-[11.5px] text-ink-500">+{num(theirs.length - 3)}</span>}
              </div>
            </motion.div>
          );
        })}
        <motion.div initial={reduce ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.2, duration: 0.6, ease: EASE }} className="flex min-w-0 flex-col justify-between rounded-[20px] bg-night-900 p-5 text-white">
          <div>
            <p className="text-[18px] leading-snug font-semibold">{tx("Run a small business and like explaining it?", "ছোট ব্যবসা চালান আর বোঝাতে ভালোবাসেন?")}</p>
          </div>
          <Link href="/contact" className="mt-5 inline-flex h-10 w-fit items-center gap-1.5 rounded-full bg-lime-300 px-4 text-[13px] font-semibold text-night-900 transition hover:bg-lime-200">{tx("Get in touch", "যোগাযোগ করুন")}<ArrowRight className="h-4 w-4" /></Link>
        </motion.div>
      </div>
    </section>
  );
}
