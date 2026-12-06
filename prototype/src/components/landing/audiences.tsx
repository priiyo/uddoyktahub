"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { BadgeCheck, BookOpenCheck, ClipboardCheck, FileText, MessageSquareText, ShieldCheck, Users } from "lucide-react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const VIOLET = "#7c5cff";
const CORAL = "#ff6a3d";

function Card({ children, title, body, href, className, i }: { children: React.ReactNode; title: string; body: string; href: string; className?: string; i: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 0.8, delay: (i % 3) * 0.08, ease: EASE }}
      whileHover={reduce ? undefined : { y: -4 }}
      className={cn("group min-w-0", className)}
    >
      <Link href={href} className="flex h-full flex-col overflow-hidden rounded-[20px] border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow duration-300 group-hover:shadow-[0_24px_48px_-24px_rgba(16,24,40,0.25)] sm:p-6">
        <div className="relative flex min-h-[190px] flex-1 items-center justify-center">{children}</div>
        <h3 className="mt-5 text-[19px] font-semibold tracking-[-0.01em] text-ink-900">{title}</h3>
        <p className="mt-1.5 text-[14px] leading-relaxed text-ink-500">{body}</p>
      </Link>
    </motion.div>
  );
}

/** Stacked bars that grow when scrolled into view, with a small tooltip tag on the tallest. */
function Bars({ data, labels, title, tag, peak }: { data: [number, number][]; labels: string[]; title: string; tag: string; peak: number }) {
  const reduce = useReducedMotion();
  return (
    <div className="w-full max-w-[260px] rounded-2xl border border-black/[0.06] bg-white p-3.5 shadow-[0_12px_32px_-16px_rgba(16,24,40,0.25)]">
      <p className="text-[11.5px] font-medium text-ink-700">{title}</p>
      <div className="mt-3 flex h-28 items-end gap-2.5">
        {data.map(([a, b], i) => (
          <div key={i} className="relative flex h-full flex-1 flex-col justify-end">
            {i === peak && (
              <motion.span initial={reduce ? false : { opacity: 0, y: 6 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.9, duration: 0.4 }} className="absolute -top-1 left-1/2 -translate-x-1/2 rounded bg-ink-900 px-1.5 py-0.5 text-[9.5px] font-semibold whitespace-nowrap text-white">
                {tag}
              </motion.span>
            )}
            <motion.span className="block rounded-t-[3px]" style={{ background: CORAL }} initial={{ height: reduce ? `${b}%` : 0 }} whileInView={{ height: `${b}%` }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.15 + i * 0.07, ease: EASE }} />
            <motion.span className="block" style={{ background: VIOLET }} initial={{ height: reduce ? `${a}%` : 0 }} whileInView={{ height: `${a}%` }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.25 + i * 0.07, ease: EASE }} />
            <span className="mt-1 text-center text-[9.5px] text-ink-400">{labels[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Notification chips that slide in and settle into a stack, over faint concentric rings. */
function ChipStack({ chips }: { chips: { icon: React.ReactNode; text: string; color: string }[] }) {
  const reduce = useReducedMotion();
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      {[220, 160, 100].map((d) => (
        <span key={d} className="absolute rounded-full border border-black/[0.05]" style={{ width: d, height: d }} aria-hidden />
      ))}
      <div className="relative w-full max-w-[250px]">
        {chips.map((c, i) => (
          <motion.div
            key={c.text}
            initial={reduce ? false : { opacity: 0, x: i % 2 ? 40 : -40 }}
            whileInView={{ opacity: i === 0 ? 1 : 1 - i * 0.28, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.2 + i * 0.15, ease: EASE }}
            className="absolute inset-x-0 flex items-center gap-2.5 rounded-xl border border-black/[0.06] bg-white px-3 py-2.5 shadow-[0_10px_24px_-14px_rgba(16,24,40,0.3)]"
            style={{ top: i * 14, zIndex: 10 - i, scale: 1 - i * 0.06 }}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: c.color }}>{c.icon}</span>
            <span className="truncate text-[12.5px] font-medium text-ink-800">{c.text}</span>
          </motion.div>
        ))}
        <div className="h-[72px]" />
      </div>
    </div>
  );
}

/** Two quote documents that fan apart on hover, with a verified badge. */
function Docs({ a, b, badge }: { a: string; b: string; badge: string }) {
  return (
    <div className="relative h-[170px] w-full max-w-[260px]">
      {[a, b].map((t, i) => (
        <div key={t} className={cn("absolute top-3 w-[56%] rounded-xl border border-black/[0.06] bg-white p-3 shadow-[0_12px_28px_-16px_rgba(16,24,40,0.3)] transition-transform duration-500", i === 0 ? "left-0 -rotate-6 group-hover:-translate-x-2 group-hover:-rotate-[10deg]" : "right-0 rotate-6 group-hover:translate-x-2 group-hover:rotate-[10deg]")}>
          <FileText className="h-4 w-4 text-ink-300" />
          <p className="mt-2 text-[11.5px] font-semibold text-ink-800">{t}</p>
          <div className="mt-2 space-y-1.5">
            <span className="block h-1.5 w-full rounded-full bg-ink-100" />
            <span className="block h-1.5 w-4/5 rounded-full bg-ink-100" />
            <span className="block h-1.5 w-3/5 rounded-full bg-ink-100" />
          </div>
        </div>
      ))}
      <motion.span initial={{ scale: 0.6, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.4 }} className="absolute top-[62px] left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-2xl text-white shadow-[0_12px_28px_-8px_rgba(124,92,255,0.7)]" style={{ background: VIOLET }} title={badge}>
        <ShieldCheck className="h-6 w-6" />
      </motion.span>
    </div>
  );
}

/** Ring of initials that slowly orbits a centre icon. Initials only: no faces of real people. */
function Orbit({ names }: { names: { i: string; hue: number }[] }) {
  return (
    <div className="relative h-[190px] w-[190px]">
      <div className="orbit absolute inset-0">
        {names.map((n, k) => {
          const ang = (k / names.length) * Math.PI * 2;
          const x = 95 + Math.cos(ang) * 80 - 18;
          const y = 95 + Math.sin(ang) * 80 - 18;
          return (
            <span key={k} className="orbit-counter absolute flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-[11px] font-semibold text-white shadow-[0_6px_14px_-6px_rgba(16,24,40,0.4)]" style={{ left: x, top: y, background: `hsl(${n.hue} 55% 48%)` }}>
              {n.i}
            </span>
          );
        })}
      </div>
      <span className="absolute top-1/2 left-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-[0_10px_30px_-12px_rgba(16,24,40,0.35)]">
        <Users className="h-6 w-6 text-ink-800" />
      </span>
    </div>
  );
}

/** Audience bento: who UddoyktaHub is for, each with a small animated preview (sample data). */
export function LandingAudiences() {
  const { tx, L, num } = useI18n();
  const days = [tx("Sat", "শনি"), tx("Sun", "রবি"), tx("Mon", "সোম"), tx("Tue", "মঙ্গল"), tx("Wed", "বুধ")];
  const months = [tx("Jul", "জুলাই"), tx("Aug", "আগ"), tx("Sep", "সেপ্ট"), tx("Oct", "অক্টো"), tx("Nov", "নভে")];
  const learners = [
    { n: { en: "Rahima Akter", bn: "রহিমা আক্তার" }, d: { en: "Rajshahi · Kantha", bn: "রাজশাহী · কাঁথা" }, hue: 160 },
    { n: { en: "Farhan Ahmed", bn: "ফারহান আহমেদ" }, d: { en: "Chattogram · Design", bn: "চট্টগ্রাম · ডিজাইন" }, hue: 220 },
    { n: { en: "Shapla Das", bn: "শাপলা দাস" }, d: { en: "Barishal · Bookkeeping", bn: "বরিশাল · হিসাব" }, hue: 20 },
  ];
  const reduce = useReducedMotion();
  const cohortBars = [32, 44, 38, 52, 46, 71];

  return (
    <section className="bg-[#f2f3f0]">
      <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-xl text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink-900 sm:text-[44px]">{tx("Built for everyone around a new business.", "নতুন ব্যবসার চারপাশের সবার জন্য।")}</h2>
          <p className="max-w-sm text-[15px] text-ink-500">{tx("Sample data. Each card shows a piece of the real workspace that person gets.", "নমুনা ডেটা। প্রতিটি কার্ডে সেই মানুষের আসল ওয়ার্কস্পেসের একটি অংশ।")}</p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <Card i={0} href="/programmes" title={tx("For learners", "শিক্ষার্থীদের জন্য")} body={tx("Lessons, attendance and your capstone in one place, in Bangla or English.", "পাঠ, উপস্থিতি ও ক্যাপস্টোন এক জায়গায়, বাংলা বা ইংরেজিতে।")}>
            <Bars title={tx("This week's learning", "এই সপ্তাহের শেখা")} tag={tx("+18%", "+১৮%")} peak={2} labels={days} data={[[30, 18], [42, 22], [58, 26], [36, 20], [44, 16]]} />
          </Card>

          <Card i={1} href="/login" title={tx("For trainers & mentors", "প্রশিক্ষক ও মেন্টরদের জন্য")} body={tx("See who submitted, who is falling behind and whose offer needs a second look.", "কে জমা দিলেন, কে পিছিয়ে, কার অফার আবার দেখা দরকার, তা দেখুন।")}>
            <ChipStack
              chips={[
                { icon: <ClipboardCheck className="h-4 w-4" />, text: tx("Capstone submitted · Rahima", "ক্যাপস্টোন জমা · রহিমা"), color: CORAL },
                { icon: <BookOpenCheck className="h-4 w-4" />, text: tx("Attendance marked · 34 of 38", "উপস্থিতি · ৩৮ জনে ৩৪"), color: VIOLET },
                { icon: <MessageSquareText className="h-4 w-4" />, text: tx("Feedback due · 3 offers", "মতামত বাকি · ৩টি অফার"), color: "#1fa57a" },
              ]}
            />
          </Card>

          <Card i={2} href="/marketplace" title={tx("For SMEs & buyers", "এসএমই ও ক্রেতাদের জন্য")} body={tx("Post a request, compare quotes from verified sellers and pay only through bKash, Nagad or card.", "অনুরোধ দিন, যাচাইকৃত বিক্রেতার কোটেশন তুলনা করুন, পরিশোধ শুধু বিকাশ, নগদ বা কার্ডে।")}>
            <Docs a={tx("Quote · ৳68,000", "কোটেশন · ৳৬৮,০০০")} b={tx("Quote · ৳72,000", "কোটেশন · ৳৭২,০০০")} badge={tx("Verified sellers", "যাচাইকৃত বিক্রেতা")} />
          </Card>

          {/* Wide card: institutions */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "0px 0px -80px 0px" }}
            transition={{ duration: 0.8, ease: EASE }}
            whileHover={reduce ? undefined : { y: -4 }}
            className="group min-w-0 md:col-span-2"
          >
            <Link href="/institutions" className="grid h-full gap-6 overflow-hidden rounded-[20px] border border-black/[0.06] bg-white p-5 transition-shadow duration-300 group-hover:shadow-[0_24px_48px_-24px_rgba(16,24,40,0.25)] sm:p-6 lg:grid-cols-[0.9fr_1.4fr]">
              <div className="flex flex-col">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-[0_10px_24px_-10px_rgba(255,106,61,0.8)]" style={{ background: CORAL }}>
                  <BadgeCheck className="h-5 w-5" />
                </span>
                <h3 className="mt-auto pt-10 text-[21px] font-semibold tracking-[-0.01em] text-ink-900">{tx("For institutions & sponsors", "প্রতিষ্ঠান ও স্পনসরদের জন্য")}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-ink-500">{tx("Every learner you fund, their offer, and whether they got a first paid order. Ready to export for your board.", "আপনার অর্থায়িত প্রতিজন শিক্ষার্থী, তাঁর অফার, আর প্রথম পরিশোধিত অর্ডার পেলেন কি না। বোর্ডের জন্য এক্সপোর্ট-প্রস্তুত।")}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-black/[0.06] p-3.5">
                  <p className="text-[12px] font-semibold text-ink-800">{tx("Your learners", "আপনার শিক্ষার্থী")}</p>
                  <ul className="mt-2.5 divide-y divide-black/[0.05]">
                    {learners.map((p, k) => (
                      <motion.li key={k} initial={reduce ? false : { opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 + k * 0.12, duration: 0.5 }} className="flex items-center gap-2.5 py-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10.5px] font-semibold text-white" style={{ background: `hsl(${p.hue} 50% 45%)` }}>{L(p.n).split(" ").map((w) => w[0]).join("")}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-medium text-ink-800">{L(p.n)}</span>
                          <span className="block truncate text-[11px] text-ink-400">{L(p.d)}</span>
                        </span>
                        {k < 2 && <span className="rounded-full bg-success-50 px-1.5 py-0.5 text-[10px] font-semibold text-success-600">{tx("Paid order", "পরিশোধিত")}</span>}
                      </motion.li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-black/[0.06] p-3.5">
                  <p className="text-[12px] font-semibold text-ink-800">{tx("First paid orders", "প্রথম পরিশোধিত অর্ডার")}</p>
                  <div className="relative mt-3 flex h-28 items-end gap-2">
                    {cohortBars.map((h, k) => (
                      <div key={k} className="relative flex h-full flex-1 flex-col justify-end">
                        {k === cohortBars.length - 1 && <span className="absolute -top-1 left-1/2 -translate-x-1/2 rounded bg-ink-900 px-1.5 py-0.5 text-[9.5px] font-semibold text-white">{num(46)}%</span>}
                        <motion.span className="block rounded-t-[4px]" style={{ background: k === cohortBars.length - 1 ? `linear-gradient(180deg, ${VIOLET}, #b9a8ff)` : "#ebe8f5" }} initial={{ height: reduce ? `${h}%` : 0 }} whileInView={{ height: `${h}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: 0.2 + k * 0.08, ease: EASE }} />
                      </div>
                    ))}
                  </div>
                  <div className="mt-1 flex justify-between text-[9.5px] text-ink-400">{[...months, tx("Dec", "ডিসে")].map((m) => <span key={m}>{m}</span>)}</div>
                </div>
              </div>
            </Link>
          </motion.div>

          <Card i={4} href="/programmes" title={tx("For the whole cohort", "পুরো ব্যাচের জন্য")} body={tx("Learners, trainers and mentors in one group, so questions get answered by people who have done it.", "শিক্ষার্থী, প্রশিক্ষক ও মেন্টর এক দলে, যাঁরা করেছেন তাঁরাই উত্তর দেন।")}>
            <Orbit names={[{ i: "RA", hue: 160 }, { i: "FA", hue: 220 }, { i: "SD", hue: 20 }, { i: "PS", hue: 280 }, { i: "TH", hue: 40 }, { i: "NK", hue: 340 }, { i: "MI", hue: 190 }, { i: "SB", hue: 100 }]} />
          </Card>
        </div>
      </div>
    </section>
  );
}
