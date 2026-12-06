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
    <div className="paper-grain bg-ivory">
      {/* Hero */}
      <section className="paper-grain paper-grain-dark relative overflow-hidden bg-brand-800 text-white">
        <HeroLight dark />
        <StitchField gold />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gold-400/40" aria-hidden />
        <div className="mx-auto max-w-[1240px] px-4 pt-10 pb-16 sm:px-6 lg:pt-16 lg:pb-24">
        <div className="grid items-end gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div>
            <motion.p {...rise(0)} className="flex items-center gap-3 text-[13px] text-gold-200"><span className="h-px w-8 bg-gold-300/70" aria-hidden />
              {tx("Rajshahi · Rangpur · Bogura · Dhaka, and online", "রাজশাহী · রংপুর · বগুড়া · ঢাকা, এবং অনলাইনে")}
            </motion.p>
            <motion.h1 {...rise(0.05)} className="font-display mt-4 text-[40px] leading-[1.04] font-medium text-white sm:text-[60px] lg:text-[68px]">
              {tx("Training that ends with a", "প্রশিক্ষণের শেষে শুধু সনদ নয়,")}{" "}
              <em className="text-gold-300 italic">{tx("paying customer,", "একজন সত্যিকারের ক্রেতা।")}</em>
              {tx(" not a certificate.", "")}
            </motion.h1>
            <motion.p {...rise(0.12)} className="mt-6 max-w-[34rem] text-[17px] leading-relaxed text-white/80">
              {tx(
                "UddoyktaHub runs funded cohorts for new entrepreneurs, helps each one turn their final project into something they can sell, and lists it where local buyers already look. Sponsors see who actually got paid.",
                "উদ্যোক্তাহাব নতুন উদ্যোক্তাদের জন্য অর্থায়িত ব্যাচ চালায়, প্রত্যেকের শেষ প্রজেক্টকে বিক্রিযোগ্য কিছুতে রূপ দিতে সাহায্য করে, আর সেটি তুলে ধরে যেখানে স্থানীয় ক্রেতারা আগে থেকেই খোঁজেন। কে সত্যিই টাকা পেলেন, স্পনসর তা দেখতে পান।",
              )}
            </motion.p>
            <motion.div {...rise(0.18)} className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/register">
                <Button size="lg" variant="gold">
                  {tx("Join a cohort", "ব্যাচে যোগ দিন")}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login" className="group inline-flex items-center gap-1 px-2 py-2 text-[15px] font-medium text-white underline decoration-gold-300/60 underline-offset-4 hover:decoration-gold-300">
                {tx("or look around as a demo user", "অথবা ডেমো ব্যবহারকারী হিসেবে ঘুরে দেখুন")}
              </Link>
            </motion.div>
          </div>

          {/* Photo collage */}
          <motion.figure {...(reduce ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: 0.1, duration: 0.8 } })} className="relative">
            <div className="grid grid-cols-[1.25fr_1fr] gap-3">
              <Shot p={PHOTOS.bdOffice} w={560} eager className="row-span-2 aspect-[4/5] rounded-[6px] sm:aspect-auto sm:h-full" />
              <Shot p={PHOTOS.onlineSeller} w={420} eager className="aspect-square rounded-[6px]" />
              <Shot p={PHOTOS.laptopGirl} w={420} eager className="aspect-square rounded-[6px]" />
            </div>
            <div className="absolute -bottom-5 left-4 max-w-[15rem] rounded-[6px] border border-gold-300/60 bg-surface text-ink-900 px-4 py-3 shadow-raised sm:left-[-1.5rem]">
              <p className="text-[11px] tracking-wide text-ink-500 uppercase">{tx("Sample order", "নমুনা অর্ডার")} · DEMO</p>
              <p className="mt-1 text-[14px] leading-snug text-ink-800">{tx("Embroidered cushion covers for a Dhaka gift shop", "ঢাকার একটি গিফট শপের জন্য নকশি কুশন কভার")}</p>
              <p className="mt-1 text-[13px] font-semibold text-ink-900 tabular">{bdt(7050)} <span className="font-normal text-success-600">· {tx("paid, confirmed by bKash", "পরিশোধিত, বিকাশ নিশ্চিত করেছে")}</span></p>
            </div>
            <figcaption className="mt-9 text-right text-[11px] text-white/55">{tx("Photos: Unsplash, free licence. Scenes only, not the demo personas.", "ছবি: আনস্প্ল্যাশ, ফ্রি লাইসেন্স। শুধু দৃশ্য, ডেমো চরিত্র নন।")}</figcaption>
          </motion.figure>
        </div>
      </div>
      </section>

      {/* How it works: numbered, rule-separated */}
      <section className="bg-ivory">
        <div className="mx-auto grid max-w-[1240px] gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:py-24">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="font-display text-[32px] leading-[1.1] font-medium text-ink-900 sm:text-[42px]">{tx("Five steps, one record.", "পাঁচ ধাপ, একটাই রেকর্ড।")}</h2>
            <p className="mt-4 max-w-sm text-[15.5px] leading-relaxed text-ink-600">
              {tx(
                "Most programmes stop at the certificate. Here the same account carries a learner from the first class to the first order, so nothing has to be re-entered and nothing gets lost between steps.",
                "বেশিরভাগ প্রোগ্রাম সনদেই থেমে যায়। এখানে একই অ্যাকাউন্ট একজন শিক্ষার্থীকে প্রথম ক্লাস থেকে প্রথম অর্ডার পর্যন্ত নিয়ে যায়, তাই কিছু আবার লিখতে হয় না, মাঝপথে কিছু হারায়ও না।",
              )}
            </p>
            <Shot p={PHOTOS.classroom} w={640} className="mt-8 hidden aspect-[4/3] rounded-[6px] lg:block" />
          </div>
          <ol className="divide-y divide-line border-y border-line">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.href + i} delay={i * 0.05} className="grid grid-cols-[3rem_1fr] gap-4 py-7 sm:grid-cols-[4.5rem_1fr]">
                <span className="font-display text-[34px] leading-none text-gold-500 tabular sm:text-[44px]">{num(i + 1)}</span>
                <div className="min-w-0">
                  <h3 className="text-[19px] font-semibold text-ink-900">{tx(s.en[0], s.bn[0])}</h3>
                  <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-600">{tx(s.en[1], s.bn[1])}</p>
                  <Link href={s.href} className="mt-3 inline-flex items-center gap-1 text-[13.5px] font-medium text-brand-700 hover:underline">
                    {tx("See it in the demo", "ডেমোতে দেখুন")}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Who it's for: photo-led */}
      <section className="bg-stone">
        <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-24">
        <h2 className="font-display max-w-2xl text-[32px] leading-[1.1] font-medium text-ink-900 sm:text-[42px]">{tx("Three kinds of people use it.", "তিন ধরনের মানুষ এটি ব্যবহার করেন।")}</h2>
        <div className="mt-10 grid gap-x-6 gap-y-12 md:grid-cols-3">
          {[
            { a: MODULE_ACCENT.studio, p: PHOTOS.phoneLaptop, t: tx("People starting something", "যাঁরা কিছু শুরু করছেন"), b: tx("Home cooks, tailors, designers, farmers with a surplus. You learn with your batch, then sell what you already know how to make.", "ঘরে রান্না করেন, দর্জি, ডিজাইনার, বাড়তি ফসলের কৃষক। ব্যাচের সঙ্গে শিখুন, তারপর যা বানাতে জানেন তা-ই বিক্রি করুন।"), href: "/programmes", cta: tx("Browse courses", "কোর্স দেখুন") },
            { a: MODULE_ACCENT.inst, p: PHOTOS.meeting, t: tx("Whoever pays for the training", "যাঁরা প্রশিক্ষণের খরচ দেন"), b: tx("Banks' CSR teams, NGOs, universities. Fund a cohort and get a report that counts orders and income, not attendance.", "ব্যাংকের সিএসআর টিম, এনজিও, বিশ্ববিদ্যালয়। একটি ব্যাচে অর্থায়ন করুন, আর এমন রিপোর্ট পান যা উপস্থিতি নয়, অর্ডার ও আয় গোনে।"), href: "/institutions", cta: tx("For institutions", "প্রতিষ্ঠানের জন্য") },
            { a: MODULE_ACCENT.market, p: PHOTOS.pairLaptop, t: tx("Small businesses that need help", "সাহায্য দরকার এমন ছোট ব্যবসা"), b: tx("Need a logo, a VAT return or two hundred gift boxes? Pick a fixed-price package or post a request and compare quotes.", "লোগো, ভ্যাট রিটার্ন বা দুশো গিফট বক্স দরকার? নির্দিষ্ট দামের প্যাকেজ বেছে নিন, অথবা অনুরোধ দিয়ে কোটেশন তুলনা করুন।"), href: "/marketplace", cta: tx("Open the marketplace", "মার্কেটপ্লেস খুলুন") },
          ].map((a) => (
            <Reveal key={a.href}><Link href={a.href} className="group block min-w-0">
              <Shot p={a.p} w={520} className="aspect-[4/3] rounded-[6px] transition-[filter] duration-300 group-hover:brightness-95" />
              <span className={cn("mt-4 block h-0.5 w-8 rounded-full", a.a.bar)} aria-hidden />
              <h3 className="mt-2 text-[19px] font-semibold text-ink-900">{a.t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-600">{a.b}</p>
              <span className={cn("mt-3 inline-flex items-center gap-1 text-[14px] font-medium group-hover:underline", a.a.text)}>
                {a.cta}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link></Reveal>
          ))}
        </div>
      </div>
      </section>

      {/* Inside the platform: one photo per module */}
      <section className="bg-ivory">
        <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-20">
          <h2 className="font-display max-w-2xl text-[28px] leading-tight font-medium text-ink-900 sm:text-[34px]">{tx("What's inside", "ভেতরে যা আছে")}</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
            {[
              { p: PHOTOS.studentsLaptop, a: MODULE_ACCENT.academy, t: tx("Academy", "একাডেমি"), b: tx("Cohort classes, lessons and certificates.", "ব্যাচের ক্লাস, পাঠ ও সনদ।"), href: "/programmes" },
              { p: PHOTOS.freelancer, a: MODULE_ACCENT.studio, t: tx("Business Studio", "বিজনেস স্টুডিও"), b: tx("Turn a project into a priced offer.", "প্রজেক্টকে দামসহ অফারে রূপ দিন।"), href: "/register" },
              { p: PHOTOS.marketing, a: MODULE_ACCENT.market, t: tx("Selling online", "অনলাইনে বিক্রি"), b: tx("Listings, orders and buyer messages.", "লিস্টিং, অর্ডার ও ক্রেতার বার্তা।"), href: "/marketplace" },
              { p: PHOTOS.taxPapers, a: MODULE_ACCENT.market, t: tx("Requests for quotes", "কোটেশনের অনুরোধ"), b: tx("SMEs post a need and compare quotes.", "এসএমই চাহিদা দেয়, কোটেশন তুলনা করে।"), href: "/marketplace" },
              { p: PHOTOS.phoneOnDesk, a: null, t: tx("Payments & plans", "পেমেন্ট ও প্ল্যান"), b: tx("bKash, Nagad or card. No wallet.", "বিকাশ, নগদ বা কার্ড। কোনো ওয়ালেট নেই।"), href: "/plans" },
              { p: PHOTOS.reportCharts, a: MODULE_ACCENT.inst, t: tx("Sponsor reports", "স্পনসর রিপোর্ট"), b: tx("Orders and income per cohort.", "প্রতি ব্যাচের অর্ডার ও আয়।"), href: "/institutions" },
              { p: PHOTOS.workshop, a: MODULE_ACCENT.academy, t: tx("Mentoring", "মেন্টরিং"), b: tx("Trainers and mentors give feedback.", "প্রশিক্ষক ও মেন্টর মতামত দেন।"), href: "/programmes" },
              { p: PHOTOS.analytics, a: null, t: tx("Admin & ops", "অ্যাডমিন ও অপস"), b: tx("Moderation, support and dashboards.", "মডারেশন, সহায়তা ও ড্যাশবোর্ড।"), href: "/login" },
            ].map((m) => (
              <Reveal key={m.t}><Link href={m.href} className="group block min-w-0">
                <Shot p={m.p} w={480} className="aspect-[4/3] rounded-[6px] transition-[filter] duration-300 group-hover:brightness-95" />
                <span className={cn("mt-3 block h-0.5 w-8 rounded-full", m.a ? m.a.bar : "bg-brand-600")} aria-hidden />
                <h3 className={cn("mt-2 text-[16px] font-semibold", m.a ? m.a.text : "text-brand-700")}>{m.t}</h3>
                <p className="mt-1 text-[13.5px] leading-relaxed text-ink-600">{m.b}</p>
              </Link></Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Marketplace */}
      <section className="bg-stone">
        <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-[28px] leading-tight font-medium text-ink-900 sm:text-[34px]">{tx("On the marketplace this week", "এই সপ্তাহে মার্কেটপ্লেসে")}</h2>
              <p className="mt-2 text-[14.5px] text-ink-500">{tx("Sample listings from sample sellers. Prices are in taka and include delivery time.", "নমুনা বিক্রেতাদের নমুনা লিস্টিং। দাম টাকায়, ডেলিভারির সময়সহ।")}</p>
            </div>
            <Link href="/marketplace" className="inline-flex items-center gap-1 text-[14.5px] font-medium text-ink-800 underline decoration-ink-300 underline-offset-4 hover:decoration-ink-800">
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
      <section className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[28px] leading-tight font-medium text-ink-900 sm:text-[34px]">{tx("Courses starting soon", "শিগগির শুরু হচ্ছে এমন কোর্স")}</h2>
            <p className="mt-2 text-[14.5px] text-ink-500">{tx("Taught live in batches, with recordings for the days you can't make it.", "ব্যাচে সরাসরি পড়ানো হয়, যেদিন আসতে পারবেন না সেদিনের জন্য রেকর্ডিং থাকে।")}</p>
          </div>
          <Link href="/programmes" className="inline-flex items-center gap-1 text-[14.5px] font-medium text-ink-800 underline decoration-ink-300 underline-offset-4 hover:decoration-ink-800">
            {tx("All courses", "সব কোর্স")}
          </Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {topCourses.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.06} className="h-full"><CourseCard c={c} /></Reveal>
          ))}
        </div>
      </section>

      {/* Plain answers */}
      <section className="bg-stone">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:py-20">
          <h2 className="font-display text-[28px] leading-tight font-medium text-ink-900 sm:text-[34px]">{tx("Straight answers", "সোজা উত্তর")}</h2>
          <dl className="divide-y divide-line border-y border-line">
            {[
              [tx("Do you hold my money?", "আপনারা কি আমার টাকা রাখেন?"), tx("No. There is no wallet. Buyers pay through bKash, Nagad or a card gateway, and the order is marked paid only when that provider confirms it.", "না। কোনো ওয়ালেট নেই। ক্রেতা বিকাশ, নগদ বা কার্ড গেটওয়ের মাধ্যমে পরিশোধ করেন, আর সেই প্রোভাইডার নিশ্চিত করলেই অর্ডার পরিশোধিত হিসেবে চিহ্নিত হয়।")],
              [tx("What does it cost a seller?", "বিক্রেতার খরচ কত?"), tx(`In this demo we use a ${num(10)}% fee on completed orders and optional monthly plans. Final pricing has not been decided.`, `এই ডেমোতে সম্পন্ন অর্ডারে ${num(10)}% ফি আর ঐচ্ছিক মাসিক প্ল্যান ধরা হয়েছে। চূড়ান্ত মূল্য এখনো ঠিক হয়নি।`)],
              [tx("Is this the real platform?", "এটা কি আসল প্ল্যাটফর্ম?"), tx("Not yet. This is a clickable prototype with sample data. Nothing you do here sends a message, takes a payment or stores personal details.", "এখনো না। এটি নমুনা ডেটাসহ একটি ক্লিকযোগ্য প্রোটোটাইপ। এখানে কিছু করলে কোনো বার্তা যায় না, পেমেন্ট হয় না, ব্যক্তিগত তথ্যও জমা হয় না।")],
              [tx("What are you aiming for?", "আপনাদের লক্ষ্য কী?"), tx(`The feasibility study targets ${num(3000)} learners and ${num(300)} businesses with real revenue in the first year. Those are targets, not results.`, `সম্ভাব্যতা সমীক্ষার লক্ষ্য প্রথম বছরে ${num(3000)} জন শিক্ষার্থী ও প্রকৃত আয়সহ ${num(300)}টি ব্যবসা। এগুলো লক্ষ্য, ফলাফল নয়।`)],
            ].map(([q, a]) => (
              <Reveal key={q} className="py-6">
                <dt className="text-[17px] font-semibold text-ink-900">{q}</dt>
                <dd className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-600">{a}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>

      {/* Closing */}
      <section className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[8px] bg-brand-800 text-white">
          <Shot p={PHOTOS.meetingRoom} w={1400} className="absolute inset-0 opacity-35" />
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
                <Button variant="gold" size="lg">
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
