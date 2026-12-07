"use client";
import Link from "next/link";
import { ArrowRight, Building2 } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { ListingCard, CourseCard } from "@/components/shared/cards";
import { Reveal } from "@/components/shared/texture";
import { LandingHero } from "@/components/landing/hero";
import { LandingJourney } from "@/components/landing/journey";
import { LandingBento } from "@/components/landing/bento";
import { LandingProduct } from "@/components/landing/product";
import { LandingAudiences } from "@/components/landing/audiences";
import { LandingStories } from "@/components/landing/stories";
import { LandingCtaBanner } from "@/components/landing/extras";

const H2 = "text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[42px]";
const PILL = "inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-4 py-2 text-[14px] font-medium text-ink-900 transition-colors hover:bg-ink-900 hover:text-white";

/**
 * Landing page (v2, approved 07 Dec): learner first. Five steps merged into the journey band,
 * learner-outcome sample figures and a cost line in the hero, sponsor content reduced to one pointer,
 * one honest status line instead of empty partner-logo slots.
 */
export function Landing() {
  const { tx } = useI18n();
  const listings = useApp((s) => s.listings);
  const courses = useApp((s) => s.courses);
  const featured = listings.filter((l) => l.status === "published" && l.featured).slice(0, 4);
  const topCourses = courses.filter((c) => c.status === "published").sort((a, b) => b.learners - a.learners).slice(0, 3);

  return (
    <div className="bg-canvas">
      {/* 1 hero + 2 journey (the five steps live here now) */}
      <div className="bg-[#eaf2ee]">
        <LandingHero />
        <LandingJourney />
      </div>

      {/* 3 courses: the learner's first question */}
      <section className="bg-[#eaf2ee]">
        <div className="mx-auto max-w-[1240px] px-4 pt-6 pb-16 sm:px-6 lg:pb-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className={H2}>{tx("Start with a course", "একটি কোর্স দিয়ে শুরু করুন")}</h2>
              <p className="mt-2 text-[14.5px] text-ink-500">{tx("Taught in Bangla, in batches, with a trainer who marks your work.", "বাংলায়, ব্যাচে, এমন প্রশিক্ষকের সাথে যিনি আপনার কাজ দেখে দেন।")}</p>
            </div>
            <Link href="/programmes" className={PILL}>{tx("All courses", "সব কোর্স")}</Link>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {topCourses.map((c, i) => <Reveal key={c.id} delay={i * 0.06} className="h-full"><CourseCard c={c} /></Reveal>)}
          </div>
        </div>
      </section>

      {/* 4 modules */}
      <LandingBento />

      {/* 5 product views */}
      <div className="bg-[#eaf2ee]"><LandingProduct /></div>

      {/* 6 who it is for */}
      <div className="bg-canvas"><LandingAudiences /></div>

      {/* 7 marketplace */}
      <section className="bg-[#eaf2ee]">
        <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className={H2}>{tx("Where your offer ends up", "আপনার অফার যেখানে পৌঁছায়")}</h2>
              <p className="mt-2 text-[14.5px] text-ink-500">{tx("Sample listings. Fixed prices in taka, delivery days stated up front.", "নমুনা লিস্টিং। টাকায় নির্দিষ্ট দাম, ডেলিভারির দিন আগেই বলা।")}</p>
            </div>
            <Link href="/marketplace" className={PILL}>{tx("Browse the marketplace", "মার্কেটপ্লেস দেখুন")}</Link>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((l, i) => <Reveal key={l.id} delay={i * 0.06} className="h-full"><ListingCard l={l} /></Reveal>)}
          </div>
        </div>
      </section>

      {/* 8 stories + an honest status line instead of empty logo slots */}
      <div className="bg-canvas">
        <LandingStories />
        <div className="mx-auto max-w-[1100px] px-4 pb-14 sm:px-6">
          <p className="rounded-2xl border border-black/[0.06] bg-white/70 px-5 py-4 text-[13.5px] leading-relaxed text-ink-600">
            <b className="font-semibold text-ink-900">{tx("Where things stand:", "এখনকার অবস্থা:")}</b>{" "}
            {tx("this is a working prototype. Pilot cohorts are being arranged with training partners, and their names will appear here once agreements are signed. Stories and figures on this page are samples.", "এটি একটি চালু প্রোটোটাইপ। প্রশিক্ষণ অংশীদারদের সাথে পাইলট ব্যাচের আয়োজন চলছে, চুক্তি সই হলে তাঁদের নাম এখানে থাকবে। এই পাতার গল্প ও সংখ্যা নমুনা।")}
          </p>
        </div>
      </div>

      {/* 9 sponsor pointer (details live on /institutions) */}
      <section className="bg-canvas">
        <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6">
          <Link href="/institutions" className="group flex flex-col gap-4 rounded-[24px] bg-night-900 p-6 text-white transition hover:bg-night-800 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <span className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10"><Building2 className="h-5 w-5 text-lime-300" /></span>
              <span>
                <span className="block text-[19px] font-semibold">{tx("Funding a cohort for your district or campus?", "আপনার জেলা বা ক্যাম্পাসের জন্য ব্যাচে অর্থায়ন করছেন?")}</span>
                <span className="mt-1 block text-[14px] text-white/65">{tx("Sponsors get a report of who finished, who listed an offer and who got paid.", "স্পনসর দেখেন কে শেষ করলেন, কে অফার দিলেন, আর কে টাকা পেলেন।")}</span>
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[14px] font-semibold text-lime-300">{tx("For institutions", "প্রতিষ্ঠানের জন্য")}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
          </Link>
        </div>
      </section>

      {/* 10 answers, cost first */}
      <section className="bg-[#eaf2ee]">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:py-20">
          <h2 className={H2}>{tx("Straight answers", "সোজা উত্তর")}</h2>
          <dl className="grid gap-3">
            {[
              [tx("What does it cost me?", "আমার খরচ কত?"), tx("Nothing if a sponsor funds your batch. Self-paced courses cost ৳1,800 to ৳3,200, and the freelancing course is free. Selling later has a 10% fee on paid orders (sample rate).", "স্পনসর ব্যাচের খরচ দিলে কিছুই না। নিজের গতিতে কোর্স ৳১,৮০০ থেকে ৳৩,২০০, আর ফ্রিল্যান্সিং কোর্স ফ্রি। পরে বিক্রি করলে পরিশোধিত অর্ডারে ১০% ফি (নমুনা হার)।")],
              [tx("How do buyers pay?", "ক্রেতারা কীভাবে পরিশোধ করেন?"), tx("With bKash, Nagad or a card, at checkout. The seller sees the order as paid as soon as the provider confirms it.", "চেকআউটে বিকাশ, নগদ বা কার্ডে। প্রোভাইডার নিশ্চিত করলেই বিক্রেতা অর্ডারটি পরিশোধিত দেখেন।")],
              [tx("Do you hold my money?", "আপনারা কি আমার টাকা রাখেন?"), tx("No. There is no wallet. The order is marked paid only when bKash, Nagad or the card gateway confirms it.", "না। কোনো ওয়ালেট নেই। বিকাশ, নগদ বা কার্ড গেটওয়ে নিশ্চিত করলেই অর্ডার পরিশোধিত হয়।")],
            ].map(([q, a]) => (
              <Reveal key={q} className="rounded-[20px] border border-black/[0.06] bg-[#f6f8f7] p-5 sm:p-6">
                <dt className="text-[17px] font-semibold text-ink-900">{q}</dt>
                <dd className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-600">{a}</dd>
              </Reveal>
            ))}
            <Link href="/plans" className={`mt-1 w-fit ${PILL}`}>{tx("See plans and pricing", "প্ল্যান ও মূল্য দেখুন")}</Link>
          </dl>
        </div>
      </section>

      {/* 11 CTA */}
      <div className="bg-canvas"><LandingCtaBanner /></div>
    </div>
  );
}
