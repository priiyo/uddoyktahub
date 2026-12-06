"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, BadgeCheck, BookOpen, Building2, CheckCircle2, GraduationCap, Lightbulb, LineChart, Rocket, ShieldCheck, Store, Wallet } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { ListingCard, CourseCard } from "@/components/shared/cards";
import { CountUp } from "@/components/ui/countup";
import { Stagger, StaggerItem } from "@/components/shared/motion";
import { DemoBadge } from "@/components/ui/demo";

const STAGES = [
  { key: "learn", icon: GraduationCap, color: "var(--color-stage-learn)", en: ["Learn", "Cohort courses in Bangla and English, with mentors and certificates."], bn: ["শিখুন", "বাংলা ও ইংরেজিতে ব্যাচভিত্তিক কোর্স, মেন্টর ও সনদসহ।"] },
  { key: "build", icon: Lightbulb, color: "var(--color-stage-build)", en: ["Build", "Business Studio turns your capstone into a priced, ready offer."], bn: ["গড়ুন", "বিজনেস স্টুডিও আপনার ক্যাপস্টোনকে দামসহ প্রস্তুত অফারে রূপ দেয়।"] },
  { key: "launch", icon: Rocket, color: "var(--color-stage-launch)", en: ["Launch", "Moderated marketplace listings with clear packages."], bn: ["চালু করুন", "স্পষ্ট প্যাকেজসহ মডারেটেড মার্কেটপ্লেস লিস্টিং।"] },
  { key: "earn", icon: Wallet, color: "var(--color-stage-earn)", en: ["Earn", "Orders and RFQs from buyers, paid through verified payment providers."], bn: ["আয় করুন", "ক্রেতাদের অর্ডার ও আরএফকিউ, যাচাইকৃত পেমেন্ট প্রোভাইডারের মাধ্যমে পরিশোধ।"] },
  { key: "scale", icon: LineChart, color: "var(--color-stage-scale)", en: ["Scale", "Verified outcomes feed sponsor reports and growth support."], bn: ["বড় হোন", "যাচাইকৃত ফলাফল স্পনসর রিপোর্ট ও প্রবৃদ্ধি সহায়তায় যুক্ত হয়।"] },
];

function HeroVisual() {
  const reduce = useReducedMotion();
  const { tx, bdt } = useI18n();
  return (
    <div className="relative mx-auto h-[380px] w-full max-w-[520px] sm:h-[420px]" aria-hidden>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6 }} className="absolute top-4 left-0 w-[78%] rounded-xl border border-line bg-surface p-4 shadow-overlay sm:left-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-ink-500">{tx("Rahima · Rajshahi", "রহিমা · রাজশাহী")}</p>
            <p className="text-[14px] font-semibold">{tx("Journey to first sale", "প্রথম বিক্রির যাত্রা")}</p>
          </div>
          <span className="rounded-full bg-success-50 px-2 py-0.5 text-[11px] font-semibold text-success-600">{tx("Earning", "আয় শুরু")}</span>
        </div>
        <div className="mt-4 flex items-center gap-1.5">
          {STAGES.map((s, i) => (
            <div key={s.key} className="flex-1">
              <div className="h-1.5 overflow-hidden rounded-full bg-ink-100">
                <motion.div className="h-full rounded-full" style={{ background: s.color }} initial={{ width: 0 }} animate={{ width: i < 4 ? "100%" : "35%" }} transition={{ delay: reduce ? 0 : 0.5 + i * 0.25, duration: reduce ? 0 : 0.6 }} />
              </div>
              <p className="mt-1.5 text-[10.5px] font-medium text-ink-500">{tx(s.en[0], s.bn[0])}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            [tx("Course", "কোর্স"), "82%"],
            [tx("Readiness", "প্রস্তুতি"), "6/8"],
            [tx("Orders", "অর্ডার"), "3"],
          ].map(([a, b]) => (
            <div key={a} className="rounded-md bg-ink-50 py-2">
              <p className="text-[15px] font-semibold tabular">{b}</p>
              <p className="text-[10.5px] text-ink-500">{a}</p>
            </div>
          ))}
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5, duration: 0.6 }} className="absolute top-[180px] right-0 w-[64%] rounded-xl border border-line bg-surface p-4 shadow-overlay">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-gold-50 text-gold-600">
            <Wallet className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-semibold">ORD-2026-1175</p>
            <p className="text-[11px] text-ink-500">{tx("bKash · verified callback", "বিকাশ · যাচাইকৃত কলব্যাক")}</p>
          </div>
          <span className="ml-auto text-[14px] font-semibold tabular">{bdt(7050)}</span>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-success-600">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {tx("Paid only after provider verification", "প্রোভাইডার যাচাইয়ের পরেই পরিশোধিত")}
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.6 }} className="absolute bottom-2 left-6 flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 shadow-overlay">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <BadgeCheck className="h-5 w-5" />
        </span>
        <div>
          <p className="text-[12.5px] font-semibold">{tx("Certificate issued", "সনদ প্রদান করা হয়েছে")}</p>
          <p className="text-[11px] text-ink-500">UH-CRT-2026-0412</p>
        </div>
      </motion.div>
      <div className="grain absolute inset-0 -z-10 rounded-[40px] bg-gradient-to-br from-brand-50 via-canvas to-gold-50" />
    </div>
  );
}

export default function Home() {
  const { tx, num } = useI18n();
  const listings = useApp((s) => s.listings);
  const courses = useApp((s) => s.courses);
  const featured = listings.filter((l) => l.status === "published" && l.featured).slice(0, 4);
  const topCourses = courses.filter((c) => c.status === "published").slice(0, 3);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
          <div>
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12.5px] font-medium text-ink-600 shadow-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              {tx("For Bangladesh's next million entrepreneurs", "বাংলাদেশের আগামী লক্ষ উদ্যোক্তার জন্য")}
            </motion.div>
            <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }} className="mt-5 text-[36px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[52px]">
              {tx("From skills to your", "দক্ষতা থেকে আপনার")}{" "}
              <span className="relative whitespace-nowrap text-brand-600">
                {tx("first verified sale.", "প্রথম যাচাইকৃত বিক্রি।")}
                <motion.svg viewBox="0 0 300 12" className="absolute -bottom-2 left-0 w-full" initial={{ pathLength: 0 }} aria-hidden>
                  <motion.path d="M2 8 C 80 2, 200 2, 298 7" fill="none" stroke="#e8a33d" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.5, duration: 0.8 }} />
                </motion.svg>
              </span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="mt-6 max-w-xl text-[16.5px] leading-relaxed text-ink-600">
              {tx(
                "UddoyktaHub connects learning, a guided business studio and a trusted marketplace, so institutions can fund cohorts and see real outcomes, not just course completions.",
                "উদ্যোক্তাহাব শিক্ষা, নির্দেশিত বিজনেস স্টুডিও ও বিশ্বস্ত মার্কেটপ্লেসকে যুক্ত করে, যাতে প্রতিষ্ঠানগুলো ব্যাচে অর্থায়ন করে শুধু কোর্স সমাপ্তি নয়, প্রকৃত ফলাফল দেখতে পারে।",
              )}
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }} className="mt-8 flex flex-wrap gap-3">
              <Link href="/register">
                <Button size="lg">
                  {tx("Start your journey", "যাত্রা শুরু করুন")}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="secondary">
                  {tx("Explore as a demo persona", "ডেমো পারসোনা হিসেবে দেখুন")}
                </Button>
              </Link>
            </motion.div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-ink-500">
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-brand-600" />{tx("Verified sellers & moderated listings", "যাচাইকৃত বিক্রেতা ও মডারেটেড লিস্টিং")}</span>
              <span className="flex items-center gap-1.5"><Wallet className="h-4 w-4 text-brand-600" />{tx("No wallet. Pay via bKash, Nagad, cards", "কোনো ওয়ালেট নেই। বিকাশ, নগদ, কার্ডে পেমেন্ট")}</span>
            </div>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-[1240px] grid-cols-2 gap-6 px-4 py-10 sm:px-6 md:grid-cols-4">
          {[
            [3000, tx("learners in year one (target)", "প্রথম বছরে শিক্ষার্থী (লক্ষ্য)")],
            [500, tx("verified sellers (target)", "যাচাইকৃত বিক্রেতা (লক্ষ্য)")],
            [300, tx("revenue-generating businesses (target)", "আয়কারী ব্যবসা (লক্ষ্য)")],
            [64, tx("districts reachable online", "অনলাইনে পৌঁছানো জেলা")],
          ].map(([n, l]) => (
            <div key={String(l)}>
              <p className="text-[30px] font-semibold tracking-[-0.02em] text-ink-900">
                <CountUp value={Number(n)} format={(v) => num(Math.round(v)) + "+"} />
              </p>
              <p className="mt-1 text-[13px] text-ink-500">{l}</p>
            </div>
          ))}
          <p className="col-span-2 text-[11.5px] text-ink-400 md:col-span-4">{tx("Targets are Feasibility Study projections shown as sample figures, not results.", "লক্ষ্যমাত্রাগুলো সম্ভাব্যতা সমীক্ষার প্রক্ষেপণ, নমুনা হিসেবে দেখানো; ফলাফল নয়।")}</p>
        </div>
      </section>

      {/* Lifecycle */}
      <section className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-[13px] font-semibold tracking-[0.08em] text-brand-600 uppercase">{tx("One connected path", "একটি সংযুক্ত পথ")}</p>
          <h2 className="mt-2 text-[30px] font-semibold tracking-[-0.02em] sm:text-[36px]">{tx("Learn → Build → Launch → Earn → Scale", "শিখুন → গড়ুন → চালু করুন → আয় করুন → বড় হোন")}</h2>
          <p className="mt-3 text-[15.5px] text-ink-600">{tx("Every step hands real work to the next, so a learner's capstone becomes a published offer and the offer becomes an order.", "প্রতিটি ধাপ পরের ধাপে বাস্তব কাজ এগিয়ে দেয়: শিক্ষার্থীর ক্যাপস্টোন হয় প্রকাশিত অফার, অফার হয় অর্ডার।")}</p>
        </div>
        <Stagger className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STAGES.map((s, i) => (
            <StaggerItem key={s.key} className="relative rounded-xl border border-line bg-surface p-5 shadow-card">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg text-white" style={{ background: s.color }}>
                <s.icon className="h-5 w-5" />
              </span>
              <p className="mt-4 text-[12px] font-semibold text-ink-400 tabular">0{i + 1}</p>
              <h3 className="text-[17px] font-semibold">{tx(s.en[0], s.bn[0])}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-600">{tx(s.en[1], s.bn[1])}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* Audiences */}
      <section className="bg-ink-900 py-20 text-white">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <h2 className="max-w-2xl text-[30px] font-semibold tracking-[-0.02em] sm:text-[36px]">{tx("Built for everyone in the ecosystem", "ইকোসিস্টেমের সবার জন্য তৈরি")}</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { icon: GraduationCap, t: tx("Entrepreneurs & learners", "উদ্যোক্তা ও শিক্ষার্থী"), b: tx("Learn in Bangla, build your offer with guidance, and sell to verified buyers.", "বাংলায় শিখুন, নির্দেশনায় অফার গড়ুন এবং যাচাইকৃত ক্রেতাদের কাছে বিক্রি করুন।"), href: "/programmes" },
              { icon: Building2, t: tx("Institutions & sponsors", "প্রতিষ্ঠান ও স্পনসর"), b: tx("Run funded cohorts and report verified outcomes: offers, orders and income.", "অর্থায়িত ব্যাচ চালান এবং যাচাইকৃত ফলাফল রিপোর্ট করুন: অফার, অর্ডার ও আয়।"), href: "/institutions" },
              { icon: Store, t: tx("Buyers & SMEs", "ক্রেতা ও এসএমই"), b: tx("Find trusted local providers, post RFQs, compare quotes and track every order.", "বিশ্বস্ত স্থানীয় সেবাদাতা খুঁজুন, আরএফকিউ দিন, কোটেশন তুলনা করুন ও অর্ডার ট্র্যাক করুন।"), href: "/marketplace" },
            ].map((a) => (
              <Link key={a.t} href={a.href} className="group rounded-xl border border-white/10 bg-white/[0.04] p-6 transition-colors hover:bg-white/[0.08]">
                <a.icon className="h-6 w-6 text-gold-300" />
                <h3 className="mt-4 text-[18px] font-semibold">{a.t}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-white/70">{a.b}</p>
                <span className="mt-5 inline-flex items-center gap-1 text-[13.5px] font-medium text-gold-300">
                  {tx("Learn more", "আরও জানুন")}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured marketplace */}
      <section className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[13px] font-semibold tracking-[0.08em] text-brand-600 uppercase">{tx("Marketplace", "মার্কেটপ্লেস")}</p>
            <h2 className="mt-2 text-[28px] font-semibold tracking-[-0.02em]">{tx("Services from verified local providers", "যাচাইকৃত স্থানীয় সেবাদাতাদের সেবা")}</h2>
          </div>
          <Link href="/marketplace" className="hidden sm:block">
            <Button variant="secondary">{tx("Browse all", "সব দেখুন")}</Button>
          </Link>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((l) => (
            <ListingCard key={l.id} l={l} />
          ))}
        </div>
      </section>

      {/* Courses */}
      <section className="mx-auto max-w-[1240px] px-4 pb-10 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[13px] font-semibold tracking-[0.08em] text-brand-600 uppercase">{tx("Academy", "একাডেমি")}</p>
            <h2 className="mt-2 text-[28px] font-semibold tracking-[-0.02em]">{tx("Practical courses, taught in cohorts", "ব্যাচভিত্তিক ব্যবহারিক কোর্স")}</h2>
          </div>
          <Link href="/programmes" className="hidden sm:block">
            <Button variant="secondary">
              <BookOpen className="h-4 w-4" />
              {tx("All courses", "সব কোর্স")}
            </Button>
          </Link>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topCourses.map((c) => (
            <CourseCard key={c.id} c={c} />
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-[1240px] px-4 pt-10 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl bg-brand-600 px-6 py-12 text-white sm:px-12">
          <svg className="absolute -right-10 -bottom-10 h-64 w-64 opacity-20" viewBox="0 0 100 100" aria-hidden>
            <circle cx="50" cy="50" r="48" fill="none" stroke="#fff" strokeDasharray="3 5" />
            <circle cx="50" cy="50" r="32" fill="none" stroke="#e8a33d" strokeDasharray="2 6" />
          </svg>
          <div className="relative max-w-xl">
            <div className="flex items-center gap-2">
              <DemoBadge />
            </div>
            <h2 className="mt-3 text-[28px] font-semibold tracking-[-0.02em]">{tx("Walk through the whole platform", "পুরো প্ল্যাটফর্ম ঘুরে দেখুন")}</h2>
            <p className="mt-2 text-[15px] text-white/80">{tx("Sign in as any of the 12 user classes, switch roles and organizations, and follow a learner from cohort to first verified sale.", "১২টি ব্যবহারকারী শ্রেণির যেকোনোটি হিসেবে সাইন ইন করুন, ভূমিকা ও প্রতিষ্ঠান পরিবর্তন করুন এবং একজন শিক্ষার্থীকে ব্যাচ থেকে প্রথম যাচাইকৃত বিক্রি পর্যন্ত অনুসরণ করুন।")}</p>
            <Link href="/login" className="mt-6 inline-block">
              <Button variant="gold" size="lg">
                {tx("Choose a demo persona", "ডেমো পারসোনা বেছে নিন")}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
