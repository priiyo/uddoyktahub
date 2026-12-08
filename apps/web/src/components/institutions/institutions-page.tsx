"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, animate, motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight, BadgeCheck, BarChart3, Briefcase, Building2, FileSpreadsheet, GraduationCap, MapPin, Rocket, ShieldCheck, Sparkles, Users } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { DemoBadge } from "@/components/ui/demo";
import { Cover } from "@/components/shared/cards";
import { isPaidOrder } from "@/services/metrics";
import { cn } from "@/lib/utils";
import { heroOrderTotal, OUTCOME_COHORT } from "@/data/demo-facts";
import { cohortHeadcount } from "@/lib/cohort";

const EASE = [0.22, 1, 0.36, 1] as const;
const PLUM = "#7a3670";

function useLoop(ms: number, n: number, ref: React.RefObject<Element | null>) {
  const reduce = useReducedMotion();
  const inView = useInView(ref);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce || !inView) return;
    const id = setInterval(() => setI((x) => (x + 1) % n), ms);
    return () => clearInterval(id);
  }, [reduce, inView, ms, n]);
  return reduce ? n - 1 : i;
}

function Count({ to }: { to: number }) {
  const { num } = useI18n();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, to, { duration: 1.4, ease: EASE, onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, to, reduce]);
  return <span ref={ref}>{num(v)}</span>;
}

/** Hero mock: an impact dashboard whose funnel re-fills and whose event feed ticks (sample data). */
function ImpactDashboard() {
  const { tx, L, bdt, num } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const tick = useLoop(2200, 4, ref);
  const funnel = [
    { l: tx("Funded", "অর্থায়িত"), v: OUTCOME_COHORT.funded, c: "#d08ac6" },
    { l: tx("Trained", "প্রশিক্ষিত"), v: OUTCOME_COHORT.finished, c: "#8f9bff" },
    { l: tx("Offer live", "অফার লাইভ"), v: OUTCOME_COHORT.offersLive, c: "#3fd1a1" },
    { l: tx("First paid order", "প্রথম পরিশোধিত অর্ডার"), v: OUTCOME_COHORT.paidSellers, c: "#c8f169" },
  ];
  const events = [
    { i: "RA", t: tx("First paid order", "প্রথম পরিশোধিত অর্ডার"), a: heroOrderTotal, c: "#c8f169" },
    { i: "FA", t: tx("Offer approved", "অফার অনুমোদিত"), a: 3500, c: "#3fd1a1" },
    { i: "SD", t: tx("Capstone submitted", "ক্যাপস্টোন জমা"), a: 0, c: "#8f9bff" },
    { i: "PS", t: tx("First paid order", "প্রথম পরিশোধিত অর্ডার"), a: 4000, c: "#c8f169" },
  ];
  const shown = [0, 1, 2].map((k) => events[(tick + k) % events.length]);
  return (
    <div ref={ref} className="relative rounded-[24px] border border-white/10 bg-night-800/80 p-5 text-white shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)] backdrop-blur-xl sm:p-6">
      <div className="flex items-center justify-between">
        <p className="text-[12.5px] text-white/60">{tx("Cohort impact", "ব্যাচের প্রভাব")} · {L(OUTCOME_COHORT.name)}</p>
        <span className="flex items-center gap-1.5 rounded-full bg-lime-300/15 px-2 py-0.5 text-[11px] font-medium text-lime-200"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime-300" />{tx("Live sample", "লাইভ নমুনা")}</span>
      </div>
      <div className="mt-4 space-y-3">
        {funnel.map((f, k) => (
          <div key={k}>
            <div className="flex justify-between text-[12px]"><span className="text-white/70">{f.l}</span><span className="font-semibold tabular">{num(f.v)}</span></div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/[0.07]">
              <motion.div key={reduce ? "s" : `${k}-${Math.floor(tick / 4)}`} className="h-full rounded-full" style={{ background: f.c, boxShadow: `0 0 14px ${f.c}88` }} initial={{ width: reduce ? `${(f.v / 40) * 100}%` : "0%" }} whileInView={{ width: `${(f.v / 40) * 100}%` }} viewport={{ once: false }} transition={{ delay: 0.2 + k * 0.18, duration: 1, ease: EASE }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 border-t border-white/10 pt-4">
        <p className="text-[11.5px] tracking-wide text-white/45 uppercase">{tx("Latest from learners", "শিক্ষার্থীদের সর্বশেষ")}</p>
        <ul className="mt-2 h-[132px] space-y-2 overflow-hidden">
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((e) => (
              <motion.li key={`${e.i}-${e.t}`} layout initial={reduce ? false : { opacity: 0, y: -14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.5, ease: EASE }} className="flex items-center gap-3 rounded-xl bg-white/[0.05] px-3 py-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold text-night-900" style={{ background: e.c }}>{e.i}</span>
                <span className="flex-1 text-[12.5px] text-white/85">{e.t}</span>
                {e.a > 0 && <span className="text-[12.5px] font-semibold tabular text-lime-200">{bdt(e.a)}</span>}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </div>
  );
}

/** Institutions & sponsors landing (P-02 companion; SRS §2.3 Institution admin, FR-LMS-004, FR-LMS-014/015). Outcome figures are live DEMO counts. */
export function InstitutionsPage() {
  const { tx, L, num, bdt } = useI18n();
  const st = useApp();
  const reduce = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const yMock = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -80]);
  const stepsRef = useRef<HTMLDivElement>(null);
  const activeStep = useLoop(2400, 4, stepsRef);
  const reportRef = useRef<HTMLDivElement>(null);
  const repTick = useLoop(2600, 3, reportRef);

  const learners = st.cohorts.reduce((a, c) => a + cohortHeadcount(c, st.enrollments), 0);
  const enrolledIn = (pid: string) => st.cohorts.filter((c) => c.programmeId === pid).reduce((a, c) => a + cohortHeadcount(c, st.enrollments), 0);
  const certs = st.certificates.length;
  const earnerIds = new Set(st.orders.filter((o) => isPaidOrder(o.status)).map((o) => o.sellerId));
  const studios = new Set([...st.listings.filter((l) => l.status === "published").map((l) => l.sellerId), ...earnerIds]).size;
  const earners = earnerIds.size;
  const active = st.programmes.filter((p) => p.status === "active");
  const districts = Array.from(new Set(st.programmes.flatMap((p) => p.districts)));

  const steps = [
    { icon: Building2, t: tx("Fund a cohort", "ব্যাচে অর্থায়ন"), d: tx("Pick districts, eligibility and seats.", "জেলা, যোগ্যতা ও আসন ঠিক করুন।"), c: "#7a3670" },
    { icon: GraduationCap, t: tx("Train with a capstone", "ক্যাপস্টোনসহ প্রশিক্ষণ"), d: tx("Classes in Bangla end in a real offer.", "বাংলায় ক্লাস, শেষে বাস্তব অফার।"), c: "#3c4aa8" },
    { icon: Rocket, t: tx("Launch on the marketplace", "মার্কেটপ্লেসে চালু"), d: tx("Checked listings, real buyers.", "যাচাইকৃত লিস্টিং, আসল ক্রেতা।"), c: "#1d7340" },
    { icon: BarChart3, t: tx("See verified outcomes", "যাচাইকৃত ফলাফল দেখুন"), d: tx("Paid orders, confirmed by the provider.", "প্রোভাইডার-নিশ্চিত পরিশোধিত অর্ডার।"), c: "#c27a12" },
  ];
  const barSets = [[22, 35, 41, 52, 61, 74], [18, 30, 46, 50, 68, 80], [25, 33, 39, 58, 64, 86]];

  return (
    <div className="pb-16">
      {/* HERO */}
      <section ref={heroRef} className="hero-under-nav relative overflow-hidden rounded-b-[28px] bg-night-900 text-white sm:rounded-b-[48px]">
        <div className="spot-dots pointer-events-none absolute inset-0" aria-hidden />
        <div className="glow-pulse pointer-events-none absolute top-[-30%] right-[-10%] h-[600px] w-[700px] rounded-full bg-[radial-gradient(closest-side,rgba(208,138,198,0.22),transparent)]" aria-hidden />
        <div className="glow-pulse pointer-events-none absolute bottom-[-30%] left-[-10%] h-[500px] w-[600px] rounded-full bg-[radial-gradient(closest-side,rgba(63,209,161,0.18),transparent)]" aria-hidden />
        <div className="relative mx-auto grid grid-cols-1 max-w-[1240px] items-center gap-12 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-20 lg:pb-24">
          <div>
            <motion.p initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1 text-[12.5px] text-white/75"><Sparkles className="h-3.5 w-3.5 text-[#d08ac6]" />{tx("For CSR teams, NGOs, universities, companies and development partners", "সিএসআর টিম, এনজিও, বিশ্ববিদ্যালয়, কোম্পানি ও উন্নয়ন সহযোগীদের জন্য")}</motion.p>
            <motion.h1 initial={reduce ? false : { opacity: 0, y: 18, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.8, ease: EASE }} className="mt-5 text-[38px] leading-[1.04] font-semibold tracking-[-0.035em] sm:text-[58px]">
              {tx("Fund entrepreneurs.", "উদ্যোক্তাদের অর্থায়ন করুন।")} <span className="font-display font-normal text-lime-300 italic">{tx("Report income, not attendance.", "উপস্থিতি নয়, আয়ের রিপোর্ট।")}</span>
            </motion.h1>
            <motion.p initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.7 }} className="mt-5 max-w-xl text-[16.5px] leading-relaxed text-white/70">
              {tx("You choose the district and who is eligible. We run the cohort, help each graduate list an offer, and report who got their first paid order.", "জেলা ও কারা যোগ্য তা আপনি ঠিক করেন। আমরা ব্যাচ চালাই, প্রত্যেক স্নাতককে অফার লিস্ট করতে সাহায্য করি, আর কে প্রথম পরিশোধিত অর্ডার পেলেন তা জানাই।")}
            </motion.p>
            <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.7 }} className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/contact?topic=institution"><Button size="lg" variant="lime">{tx("Sponsor a cohort", "ব্যাচ স্পনসর করুন")}<ArrowRight className="h-4 w-4" /></Button></Link>
              <Link href="/login"><Button size="lg" variant="ghost" className="border border-white/15 text-white hover:bg-white/10 hover:text-white">{tx("Try the sponsor demo", "স্পনসর ডেমো দেখুন")}</Button></Link>
            </motion.div>
          </div>
          <motion.div style={{ y: yMock }} initial={reduce ? false : { opacity: 0, y: 40, rotate: 2 }} animate={{ opacity: 1, rotate: 0 }} transition={{ delay: 0.25, duration: 0.9, ease: EASE }} className="relative">
            <ImpactDashboard />
            <motion.div animate={reduce ? undefined : { y: [0, -8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} className="absolute -top-6 -left-5 hidden rounded-2xl bg-lime-300 px-4 py-3 text-night-900 shadow-[0_20px_40px_-16px_rgba(200,241,105,0.6)] sm:block">
              <p className="text-[11px] font-medium opacity-70">{tx("Sold within 12 weeks", "১২ সপ্তাহে বিক্রি")}</p>
              <p className="text-[24px] leading-none font-semibold tabular">{num(OUTCOME_COHORT.soldPct)}%</p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto mt-16 max-w-[1240px] px-4 sm:px-6">
        <h2 className="text-[30px] leading-tight font-semibold tracking-[-0.03em] text-ink-900 sm:text-[42px]">{tx("How a sponsored cohort", "স্পনসর ব্যাচ কীভাবে")} <span className="font-display font-normal text-[#7a3670] italic">{tx("works.", "কাজ করে।")}</span></h2>
        <div ref={stepsRef} className="relative mt-10">
          <div className="absolute top-7 right-[12.5%] left-[12.5%] hidden h-[3px] rounded-full bg-ink-100 md:block" aria-hidden>
            <motion.div className="h-full origin-left rounded-full bg-gradient-to-r from-[#7a3670] via-[#3c4aa8] to-[#c27a12]" animate={{ scaleX: reduce ? 1 : Math.max(activeStep / 3, 0.02) }} transition={{ duration: 0.8, ease: EASE }} />
          </div>
          <ol className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {steps.map((s, i) => {
              const on = !reduce && i === activeStep;
              return (
                <motion.li key={i} initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.6, ease: EASE }} className="relative min-w-0 text-left md:text-center">
                  <motion.span animate={{ scale: on ? 1.12 : 1, boxShadow: on ? `0 0 0 8px ${s.c}1f, 0 16px 30px -10px ${s.c}` : "0 8px 18px -12px rgba(16,24,40,0.4)" }} transition={{ duration: 0.5, ease: EASE }} className="relative z-10 inline-flex h-14 w-14 items-center justify-center rounded-2xl text-white" style={{ background: s.c }}>
                    <s.icon className="h-6 w-6" />
                  </motion.span>
                  <motion.div animate={{ y: on ? -4 : 0 }} className="mt-4 rounded-2xl border bg-white p-4 transition-colors" style={{ borderColor: on ? `${s.c}55` : "rgba(0,0,0,0.06)" }}>
                    <p className="text-[12px] font-semibold" style={{ color: s.c }}>{tx("Step", "ধাপ")} {num(i + 1)}</p>
                    <p className="mt-1 text-[16.5px] font-semibold text-ink-900">{s.t}</p>
                    <p className="mt-1 text-[13.5px] text-ink-600">{s.d}</p>
                  </motion.div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Report preview + what you get */}
      <section className="mt-20 bg-[#eaf2ee] py-16">
        <div className="mx-auto grid grid-cols-1 max-w-[1240px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.15fr_1fr]">
          <motion.div ref={reportRef} initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease: EASE }} className="min-w-0 overflow-hidden rounded-[24px] border border-black/[0.06] bg-white shadow-[0_40px_80px_-40px_rgba(16,48,42,0.45)]">
            <div className="flex items-center justify-between border-b border-black/[0.06] bg-[#f6f8f7] px-5 py-3">
              <p className="text-[13px] font-semibold text-ink-900">{tx("Sponsor outcome report", "স্পনসর ফলাফল রিপোর্ট")}</p>
              <DemoBadge />
            </div>
            <div className="grid grid-cols-3 gap-3 p-5">
              {[[tx("Learners", "শিক্ষার্থী"), OUTCOME_COHORT.funded], [tx("Offers live", "অফার লাইভ"), OUTCOME_COHORT.offersLive], [tx("Paid sellers", "পরিশোধিত বিক্রেতা"), OUTCOME_COHORT.paidSellers]].map(([l, v], k) => (
                <div key={k} className="rounded-xl bg-[#f6f8f7] p-3">
                  <p className="text-[22px] font-semibold tabular text-ink-900"><Count to={v as number} /></p>
                  <p className="text-[11.5px] text-ink-500">{l}</p>
                </div>
              ))}
            </div>
            <div className="px-5">
              <p className="text-[12px] text-ink-500">{tx("Sellers with a first paid order, by month", "প্রথম পরিশোধিত অর্ডারসহ বিক্রেতা, মাসভিত্তিক")}</p>
              <div className="mt-2 flex h-28 items-end gap-2">
                {barSets[repTick].map((h, k) => (
                  <motion.span key={k} className="flex-1 rounded-t-md" style={{ background: k === 5 ? PLUM : `${PLUM}55` }} animate={{ height: `${h}%` }} transition={{ duration: 0.8, delay: k * 0.05, ease: EASE }} />
                ))}
              </div>
            </div>
            <ul className="mt-4 divide-y divide-black/[0.05] border-t border-black/[0.05]">
              {[["RA", tx("Rahima A. · Kantha", "রহিমা আ. · কাঁথা"), tx("Paid order", "পরিশোধিত অর্ডার"), true], ["FA", tx("Farhan A. · Design", "ফারহান আ. · ডিজাইন"), tx("Paid order", "পরিশোধিত অর্ডার"), true], ["SD", tx("Shapla D. · Bookkeeping", "শাপলা দা. · হিসাব"), tx("Offer live", "অফার লাইভ"), false]].map(([i, n, s, paid]) => (
                <li key={String(i)} className="flex items-center gap-3 px-5 py-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold text-white" style={{ background: paid ? "#1d7340" : "#3c4aa8" }}>{i}</span>
                  <span className="flex-1 truncate text-[13px] text-ink-800">{n}</span>
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", paid ? "bg-market-50 text-market-600" : "bg-academy-50 text-academy-600")}>{s}</span>
                </li>
              ))}
            </ul>
          </motion.div>
          <div>
            <h2 className="text-[30px] leading-tight font-semibold tracking-[-0.03em] text-ink-900 sm:text-[40px]">{tx("A report your board", "আপনার বোর্ড যে রিপোর্ট")} <span className="font-display font-normal text-[#7a3670] italic">{tx("will actually read.", "সত্যিই পড়বে।")}</span></h2>
            <ul className="mt-7 space-y-4">
              {[
                [Users, tx("Cohort dashboard", "ব্যাচ ড্যাশবোর্ড"), tx("Enrolment, attendance, capstones and launches in one place.", "ভর্তি, উপস্থিতি, ক্যাপস্টোন ও চালু এক জায়গায়।")],
                [FileSpreadsheet, tx("Reports and exports", "রিপোর্ট ও রপ্তানি"), tx("Masked exports, limited to your own participants.", "আড়াল করা রপ্তানি, শুধু আপনার অংশগ্রহণকারীদের।")],
                [ShieldCheck, tx("Privacy by default", "ডিফল্টভাবে গোপনীয়তা"), tx("You never see another institution's learners or contracts.", "অন্য প্রতিষ্ঠানের শিক্ষার্থী বা চুক্তি দেখা যায় না।")],
              ].map(([I, t, d], k) => {
                const Icon = I as typeof Users;
                return (
                  <motion.li key={k} initial={reduce ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 + k * 0.1, duration: 0.6, ease: EASE }} className="flex gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#7a3670] text-white"><Icon className="h-5 w-5" /></span>
                    <span><span className="block text-[16px] font-semibold text-ink-900">{t as string}</span><span className="mt-0.5 block text-[14px] text-ink-600">{d as string}</span></span>
                  </motion.li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* Live demo outcomes + programmes + coverage */}
      <section className="mx-auto mt-16 max-w-[1240px] px-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-[26px] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[34px]">{tx("Running in this demo", "এই ডেমোতে চলছে")}</h2>
          <DemoBadge label={tx("Counted live from sample data in this browser. Not real programme results.", "এই ব্রাউজারের নমুনা ডেটা থেকে সরাসরি গণনা। আসল কর্মসূচির ফলাফল নয়।")} />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[[tx("Learners in cohorts", "ব্যাচে শিক্ষার্থী"), learners, "#3c4aa8"], [tx("Certificates", "সনদ"), certs, "#7a3670"], [tx("Sellers with a live offer", "লাইভ অফারসহ বিক্রেতা"), studios, "#b04a1e"], [tx("Sellers with a paid order", "পরিশোধিত অর্ডারসহ বিক্রেতা"), earners, "#1d7340"]].map(([l, v, c], k) => (
            <motion.div key={k} initial={reduce ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.08 }} className="relative overflow-hidden rounded-2xl border border-black/[0.06] bg-white p-5">
              <span className="absolute inset-x-0 top-0 h-1" style={{ background: c as string }} />
              <p className="text-[34px] font-semibold tracking-[-0.03em] text-ink-900 tabular"><Count to={v as number} /></p>
              <p className="text-[13px] text-ink-500">{l as string}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {active.map((p, k) => (
              <motion.div key={p.id} initial={reduce ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.08 }} whileHover={reduce ? undefined : { y: -4 }} className="min-w-0 overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
                <Cover hue={150} photoId={p.id} src={p.cover} width={600} className="h-36" />
                <div className="p-4">
                  <p className="text-[12px] font-medium text-[#7a3670]">{L(p.sponsor)}</p>
                  <p className="mt-0.5 font-semibold text-ink-900">{L(p.name)}</p>
                  <p className="mt-1 text-[12.5px] text-ink-500">{tx(`${enrolledIn(p.id)} of ${p.target} learners enrolled`, `${num(p.target)} জনের মধ্যে ${num(enrolledIn(p.id))} জন ভর্তি`)}</p>
                </div>
              </motion.div>
            ))}
          </div>
          <div className="relative min-w-0 overflow-hidden rounded-2xl bg-night-900 p-6 text-white">
            <div className="spot-dots pointer-events-none absolute inset-0" aria-hidden />
            <p className="relative flex items-center gap-2 text-[15px] font-semibold"><MapPin className="h-4 w-4 text-lime-300" />{tx("Districts in this demo", "এই ডেমোর জেলা")}</p>
            <ul className="relative mt-5 flex flex-wrap gap-2">
              {districts.map((d, k) => (
                <motion.li key={d} initial={reduce ? false : { opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.1 + k * 0.08, ease: EASE }} className="flex items-center gap-2 rounded-full bg-white/[0.07] px-3 py-1.5 text-[13px] ring-1 ring-white/10">
                  <span className="relative flex h-2 w-2"><span className={cn("absolute inset-0 rounded-full bg-lime-300", !reduce && "animate-ping")} style={{ animationDelay: `${k * 0.4}s`, animationDuration: "2.4s" }} /><span className="relative h-2 w-2 rounded-full bg-lime-300" /></span>
                  {d}
                </motion.li>
              ))}
            </ul>
            <p className="relative mt-5 text-[12.5px] text-white/55">{tx("Cohorts can run in any of Bangladesh's 64 districts.", "বাংলাদেশের ৬৪ জেলার যেকোনোটিতে ব্যাচ চালানো যায়।")}</p>
          </div>
        </div>
      </section>

      {/* Corporate training (QA G6, SRS §9 revenue line). Packages and price are SAMPLE values. */}
      <section id="corporate" className="mx-auto mt-16 max-w-[1240px] scroll-mt-24 px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-6 rounded-[24px] border border-black/[0.06] bg-white p-6 sm:p-8 lg:grid-cols-[1fr_1.3fr] lg:items-center">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[13px] font-medium text-[#7a3670]"><Briefcase className="h-4 w-4" />{tx("Corporate training", "কর্পোরেট প্রশিক্ষণ")}</p>
            <h2 className="mt-2 text-[26px] leading-tight font-semibold tracking-[-0.03em] text-ink-900 sm:text-[32px]">{tx("Train your staff as a private cohort.", "আপনার কর্মীদের নিজস্ব ব্যাচে প্রশিক্ষণ দিন।")}</h2>
            <p className="mt-2 text-[14px] text-ink-600">{tx("Same trainers and progress reports, built for company teams.", "একই প্রশিক্ষক ও অগ্রগতি রিপোর্ট, কোম্পানির টিমের জন্য।")}</p>
            <Link href="/contact?topic=corporate" className="mt-4 inline-block"><Button>{tx("Ask for a proposal", "প্রস্তাব চান")}<ArrowRight className="h-4 w-4" /></Button></Link>
          </div>
          <ul className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              [tx("Sales and customer service", "বিক্রি ও গ্রাহকসেবা"), 4000],
              [tx("Digital marketing", "ডিজিটাল মার্কেটিং"), 5000],
              [tx("AI tools for teams", "টিমের জন্য এআই টুল"), 6000],
            ].map(([t, p]) => (
              <li key={t as string} className="rounded-xl bg-[#f6f8f7] p-4">
                <p className="text-[14px] font-semibold text-ink-900">{t}</p>
                <p className="mt-2 text-[12.5px] text-ink-500">{tx("from", "শুরু")} <b className="text-ink-900 tabular">{bdt(p as number)}</b> {tx("per person", "জনপ্রতি")}</p>
              </li>
            ))}
            <li className="sm:col-span-3"><DemoBadge label={tx("Sample prices, not a quote.", "নমুনা মূল্য, কোটেশন নয়।")} /></li>
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto mt-16 max-w-[1240px] px-4 sm:px-6">
        <motion.div initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, ease: EASE }} className="relative overflow-hidden rounded-[28px] bg-night-900 px-6 py-12 text-white sm:px-12">
          <span className="cta-ring pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full border-[28px] border-[#d08ac6]/15" aria-hidden />
          <span className="cta-ring-slow pointer-events-none absolute -bottom-24 left-[35%] h-60 w-60 rounded-full border-[20px] border-lime-300/10" aria-hidden />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center">
            <div className="flex-1">
              <p className="flex items-center gap-2 text-[13px] text-lime-200"><BadgeCheck className="h-4 w-4" />{tx("Outcomes verified by payment provider confirmations", "পেমেন্ট প্রোভাইডারের নিশ্চিতকরণে যাচাইকৃত ফলাফল")}</p>
              <h2 className="mt-3 text-[30px] leading-tight font-semibold tracking-[-0.03em] sm:text-[42px]">{tx("Plan your first cohort", "আপনার প্রথম ব্যাচ")} <span className="font-display font-normal text-lime-300 italic">{tx("with us.", "পরিকল্পনা করুন।")}</span></h2>
            </div>
            <Link href="/contact?topic=institution"><Button size="lg" variant="lime">{tx("Talk to us", "যোগাযোগ করুন")}<ArrowRight className="h-4 w-4" /></Button></Link>
          </div>
        </motion.div>
        <p className="mt-4 text-center text-[12px] text-ink-400">{tx(`Sample cohort pricing from the Feasibility Study: ${bdt(300000)} to ${bdt(1500000)} per cohort. A projection, not a quote; not approved.`, `ফিজিবিলিটি স্টাডির নমুনা ব্যাচ মূল্য: প্রতি ব্যাচ ${bdt(300000)} থেকে ${bdt(1500000)}। প্রক্ষেপণ, কোটেশন নয়; অনুমোদিত নয়।`)}</p>
      </section>
    </div>
  );
}
