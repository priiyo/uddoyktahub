"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { ListingCard, CourseCard, Cover } from "@/components/shared/cards";
import { DemoBadge } from "@/components/ui/demo";
import { PHOTOS, type Photo } from "@/data/photos";
import { cn } from "@/lib/utils";
import { LandingHero } from "@/components/landing/hero";
import { LandingBento } from "@/components/landing/bento";
import { LandingAudiences } from "@/components/landing/audiences";
import { LandingSteps } from "@/components/landing/steps";
import { LandingJourney } from "@/components/landing/journey";
import { LandingStories } from "@/components/landing/stories";
import { LandingProduct } from "@/components/landing/product";
import { LandingTrust, LandingPhotoBand, LandingCtaBanner } from "@/components/landing/extras";
import { MODULE_ACCENT } from "@/lib/modules";
import { HeroLight, Reveal, StitchField } from "@/components/shared/texture";

/** Photo block; falls back to the generated pattern art if the image cannot load. */
function Shot({ p, w, className, eager }: { p: Photo; w: number; className?: string; eager?: boolean }) {
  return <Cover hue={155} seed={p.id.length} photo={p} width={w} priority={eager} className={cn("bg-ink-100", className)} />;
}

const STEPS = [
  {
    en: ["Learn", "A cohort of thirty to fifty people, a trainer who knows the district, and classes in Bangla. Lessons are short and every module ends with something you make, not a quiz."],
    bn: ["শিখুন", "৩০ থেকে ৫০ জনের একটি ব্যাচ, জেলাটা চেনেন এমন একজন প্রশিক্ষক, আর বাংলায় ক্লাস। পাঠগুলো ছোট, আর প্রতিটি মডিউল শেষ হয় কিছু একটা বানিয়ে, কুইজ দিয়ে নয়।"],
    href: "/programmes",
  },
  {
    en: ["Build", "The capstone becomes an offer: what you sell, to whom, for how much and how fast. The Business Studio asks the questions a buyer would ask before you publish."],
    bn: ["গড়ুন", "ক্যাপস্টোন হয়ে ওঠে একটি অফার: কী বিক্রি করবেন, কার কাছে, কত দামে, কত দিনে। প্রকাশের আগে ক্রেতা যে প্রশ্ন করবেন, বিজনেস স্টুডিও সেগুলোই আগে করে।"],
    href: "/register",
  },
  {
    en: ["Launch", "A person on the ops team reads every listing before it goes live. Packages have fixed prices and delivery days, so nobody has to haggle in the comments."],
    bn: ["চালু করুন", "প্রতিটি লিস্টিং লাইভ হওয়ার আগে অপস টিমের একজন মানুষ পড়ে দেখেন। প্যাকেজের দাম ও ডেলিভারির দিন নির্দিষ্ট, তাই কমেন্টে দরদাম করতে হয় না।"],
    href: "/marketplace",
  },
  {
    en: ["Earn", "Buyers pay by bKash, Nagad or card. An order counts as paid only after the payment provider confirms it, and the platform never holds your money."],
    bn: ["আয় করুন", "ক্রেতা বিকাশ, নগদ বা কার্ডে পরিশোধ করেন। পেমেন্ট প্রোভাইডার নিশ্চিত করার পরেই অর্ডার পরিশোধিত গণ্য হয়, আর প্ল্যাটফর্ম কখনো আপনার টাকা ধরে রাখে না।"],
    href: "/marketplace",
  },
  {
    en: ["Scale", "Completed orders flow back to whoever funded the cohort. They see who sold, what and to whom, which is what makes the next cohort easier to fund."],
    bn: ["বড় হোন", "সম্পন্ন অর্ডারের তথ্য ফিরে যায় ব্যাচের অর্থদাতার কাছে। কে, কী, কার কাছে বিক্রি করলেন তা তাঁরা দেখেন, আর এটাই পরের ব্যাচের অর্থায়ন সহজ করে।"],
    href: "/institutions",
  },
];

export default function Home() {
  const { tx, num, bdt } = useI18n();
  const reduce = useReducedMotion();
  const listings = useApp((s) => s.listings);
  const courses = useApp((s) => s.courses);
  const featured = listings.filter((l) => l.status === "published" && l.featured).slice(0, 4);
  const topCourses = courses.filter((c) => c.status === "published").slice(0, 3);
  const rise = (d = 0) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } });

  return (
    <div className="bg-canvas">
      <div className="bg-[#eaf2ee]">
        <LandingHero />
        <LandingJourney />
      </div>
      <LandingBento />
      <LandingStories />
      <LandingSteps />
      <LandingProduct />
      <LandingPhotoBand />
      <LandingAudiences />
      <LandingTrust />

      {/* Light sheet: marketplace + courses */}
      <div>
      {/* Marketplace */}
      <section className="bg-canvas">
        <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[44px]">{tx("On the marketplace this week", "এই সপ্তাহে মার্কেটপ্লেসে")}</h2>
              <p className="mt-2 text-[14.5px] text-ink-500">{tx("Sample listings from sample sellers. Prices are in taka and include delivery time.", "নমুনা বিক্রেতাদের নমুনা লিস্টিং। দাম টাকায়, ডেলিভারির সময়সহ।")}</p>
            </div>
            <Link href="/marketplace" className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-4 py-2 text-[14px] font-medium text-ink-900 transition-colors hover:bg-ink-900 hover:text-white">
              {tx("See everything", "সব দেখুন")}
            </Link>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((l, i) => (
              <Reveal key={l.id} delay={i * 0.06} className="h-full"><ListingCard l={l} /></Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Courses */}
      <section className="bg-[#eaf2ee]">
        <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[44px]">{tx("Courses starting soon", "শিগগির শুরু হচ্ছে এমন কোর্স")}</h2>
            <p className="mt-2 text-[14.5px] text-ink-500">{tx("Taught live in batches, with recordings for the days you can't make it.", "ব্যাচে সরাসরি পড়ানো হয়, যেদিন আসতে পারবেন না সেদিনের জন্য রেকর্ডিং থাকে।")}</p>
          </div>
          <Link href="/programmes" className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-4 py-2 text-[14px] font-medium text-ink-900 transition-colors hover:bg-ink-900 hover:text-white">
            {tx("All courses", "সব কোর্স")}
          </Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {topCourses.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.06} className="h-full"><CourseCard c={c} /></Reveal>
          ))}
        </div>
      </div>
      </section>

      </div>

      <LandingCtaBanner />

      {/* Plain answers */}
      <section className="bg-canvas">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:py-20">
          <h2 className="text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[44px]">{tx("Straight answers", "সোজা উত্তর")}</h2>
          <dl className="grid gap-3">
            {[
              [tx("How do buyers pay?", "ক্রেতারা কীভাবে পরিশোধ করেন?"), tx("With bKash, Nagad or a card, at checkout. The seller sees the order as paid as soon as the provider confirms it.", "চেকআউটে বিকাশ, নগদ বা কার্ডে। প্রোভাইডার নিশ্চিত করলেই বিক্রেতা অর্ডারটি পরিশোধিত দেখেন।")],
              [tx("Do you hold my money?", "আপনারা কি আমার টাকা রাখেন?"), tx("No. There is no wallet. Buyers pay through bKash, Nagad or a card gateway, and the order is marked paid only when that provider confirms it.", "না। কোনো ওয়ালেট নেই। ক্রেতা বিকাশ, নগদ বা কার্ড গেটওয়ের মাধ্যমে পরিশোধ করেন, আর সেই প্রোভাইডার নিশ্চিত করলেই অর্ডার পরিশোধিত হিসেবে চিহ্নিত হয়।")],
            ].map(([q, a]) => (
              <Reveal key={q} className="rounded-[20px] border border-black/[0.06] bg-[#f6f8f7] p-5 sm:p-6">
                <dt className="text-[17px] font-semibold text-ink-900">{q}</dt>
                <dd className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-600">{a}</dd>
              </Reveal>
            ))}
            <Link href="/plans" className="mt-1 inline-flex w-fit items-center gap-1 rounded-full border border-black/10 bg-white px-4 py-2 text-[14px] font-medium text-ink-900 transition-colors hover:bg-ink-900 hover:text-white">
              {tx("See plans and pricing", "প্ল্যান ও মূল্য দেখুন")}
            </Link>
          </dl>
        </div>
      </section>

      {/* Closing */}
      <section className="mx-auto max-w-[1240px] px-4 pb-16 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-night-800 text-white">
          <Shot p={PHOTOS.meetingRoom} w={1400} className="absolute inset-0 opacity-25" />
          <div className="glow-pulse pointer-events-none absolute -top-24 right-0 h-72 w-96 rounded-full bg-[radial-gradient(closest-side,rgba(200,241,105,0.25),transparent)]" aria-hidden />
          <div className="relative grid gap-8 px-6 py-14 sm:px-12 md:grid-cols-[1.4fr_1fr] md:items-end">
            <div>
              <DemoBadge />
              <h2 className="font-display mt-4 text-[30px] leading-[1.1] font-medium sm:text-[40px]">{tx("Click through it as anyone.", "যে কারো চোখে ঘুরে দেখুন।")}</h2>
              <p className="mt-3 max-w-lg text-[15.5px] leading-relaxed text-white/85">
                {tx(
                  `Sign in as a learner, a trainer, a sponsor, a buyer or one of the ops staff. There are ${num(12)} kinds of user and each sees a different workspace.`,
                  `শিক্ষার্থী, প্রশিক্ষক, স্পনসর, ক্রেতা বা অপস কর্মী হিসেবে সাইন ইন করুন। ${num(12)} ধরনের ব্যবহারকারী আছেন, প্রত্যেকে আলাদা ওয়ার্কস্পেস দেখেন।`,
                )}
              </p>
            </div>
            <div className="md:text-right">
              <Link href="/login" className="inline-block">
                <Button variant="lime" size="lg">
                  {tx("Pick a demo user", "ডেমো ব্যবহারকারী বেছে নিন")}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
