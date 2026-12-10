"use client";
import Link from "next/link";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { ListingCard, CourseCard } from "@/components/shared/cards";
import { Reveal } from "@/components/shared/texture";
import { LandingHero } from "@/components/landing/hero";
import { LandingJourney } from "@/components/landing/journey";
import { LandingBento } from "@/components/landing/bento";
import { LandingAudiences } from "@/components/landing/audiences";
import { LandingCtaBanner } from "@/components/landing/extras";
import { LandingAnswers } from "@/components/landing/answers";
import { LandingRoadmap } from "@/components/landing/roadmap";
import { isLive } from "@/services/academy";

const H2 = "text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[42px]";
const PILL = "inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-4 py-2 text-[14px] font-medium text-ink-900 transition-colors hover:bg-ink-900 hover:text-white";

/**
 * Landing page (v2, approved 07 Dec): learner first. Five steps merged into the journey band,
 * learner-outcome sample figures and a cost line in the hero, sponsor content reduced to one pointer,
 * decluttered 08 Dec: product tabs, status line and sponsor pointer removed (footer + CTA cover them).
 */
export function Landing() {
  const { tx } = useI18n();
  const listings = useApp((s) => s.listings);
  const courses = useApp((s) => s.courses);
  const featured = listings.filter((l) => l.status === "published").sort((a, b) => b.rating - a.rating || b.orders - a.orders).slice(0, 4);
  const topCourses = courses.filter(isLive).sort((a, b) => b.learners - a.learners).slice(0, 3);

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
              <h2 className={H2}>{tx("Which skill will you start with?", "কোন দক্ষতা দিয়ে শুরু করবেন?")}</h2>
              <p className="mt-2 text-[14.5px] text-ink-500">{tx("Every course in Bangla, starting from the basics.", "সব কোর্স বাংলায়, একদম শুরু থেকে।")}</p>
            </div>
            <Link href="/programmes" className={PILL}>{tx("All courses", "সব কোর্স")}</Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {topCourses.map((c, i) => <Reveal key={c.id} delay={i * 0.06} className="h-full"><CourseCard c={c} /></Reveal>)}
          </div>
        </div>
      </section>

      {/* 4 modules */}
      <LandingBento />

      {/* 6 who it is for */}
      <div className="bg-canvas"><LandingAudiences /></div>

      {/* 7 marketplace */}
      <section className="bg-[#eaf2ee]">
        <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className={H2}>{tx("What you build here, you sell here.", "শিখে যা বানাবেন, বিক্রি হবে এখানেই।")}</h2>
              <p className="mt-2 text-[14.5px] text-ink-500">{tx("Sample: services and products from learners", "নমুনা: শিক্ষার্থীদের সেবা ও পণ্য")}</p>
            </div>
            <Link href="/marketplace" className={PILL}>{tx("Browse the marketplace", "মার্কেটপ্লেস দেখুন")}</Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((l, i) => <Reveal key={l.id} delay={i * 0.06} className="h-full"><ListingCard l={l} /></Reveal>)}
          </div>
        </div>
      </section>

      {/* 9b scope: live vs roadmap (QA G1/G3/G5/G6) */}
      <div className="bg-[#eaf2ee]"><LandingRoadmap /></div>

      {/* 10 answers, cost first */}
      <LandingAnswers h2={H2} pill={PILL} />

      {/* 11 CTA */}
      <div className="bg-canvas"><LandingCtaBanner /></div>
    </div>
  );
}
