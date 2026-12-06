"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { BadgeCheck, BookOpenCheck, ClipboardCheck, FileText, MessageSquareText, ShieldCheck, Users } from "lucide-react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/** A counter that ticks while the element is on screen; frozen at 0 under reduced motion. */
function useTick(ms: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "0px 0px -40px 0px" });
  const reduce = useReducedMotion();
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!inView || reduce) return;
    const id = setInterval(() => setT((x) => x + 1), ms);
    return () => clearInterval(id);
  }, [inView, reduce, ms]);
  return [ref, t] as const;
}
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
      <Link href={href} className="flex h-full flex-col overflow-hidden rounded-[20px] border border-white/10 bg-white/[0.035] p-5 backdrop-blur-sm transition-shadow duration-300 group-hover:shadow-[0_0_0_1px_rgba(63,209,161,0.35),0_24px_60px_-24px_rgba(63,209,161,0.35)] sm:p-6">
        <div className="relative flex min-h-[190px] flex-1 items-center justify-center">{children}</div>
        <h3 className="mt-5 text-[19px] font-semibold tracking-[-0.01em] text-white">{title}</h3>
        <p className="mt-1.5 text-[14px] leading-relaxed text-white/60">{body}</p>
      </Link>
    </motion.div>
  );
}

/** Stacked bars that keep rising and falling between sample weeks; the tag follows the tallest bar. */
function Bars({ sets, labels, title, tags }: { sets: [number, number][][]; labels: string[]; title: string; tags: string[] }) {
  const [ref, t] = useTick(2600);
  const data = sets[t % sets.length];
  const tag = tags[t % tags.length];
  const peak = data.reduce((m, d, i, arr) => (d[0] + d[1] > arr[m][0] + arr[m][1] ? i : m), 0);
  return (
    <div ref={ref} className="w-full max-w-[260px] rounded-2xl border border-white/10 bg-night-800/90 p-3.5 shadow-[0_12px_32px_-16px_rgba(16,24,40,0.25)]">
      <p className="text-[11.5px] font-medium text-white/80">{title}</p>
      <div className="mt-3 flex h-28 items-end gap-2.5">
        {data.map(([a, b], i) => (
          <div key={i} className="relative flex h-full flex-1 flex-col justify-end">
            {i === peak && (
              <motion.span layoutId="bars-tag" transition={{ type: "spring", stiffness: 300, damping: 26 }} className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 rounded bg-lime-300 px-1.5 py-0.5 text-[9.5px] font-semibold whitespace-nowrap text-night-900">
                {tag}
              </motion.span>
            )}
            <motion.span className="block rounded-t-[3px]" style={{ background: CORAL }} initial={{ height: 0 }} animate={{ height: `${b}%` }} transition={{ duration: 1, delay: i * 0.06, ease: EASE }} />
            <motion.span className="block" style={{ background: VIOLET }} initial={{ height: 0 }} animate={{ height: `${a}%` }} transition={{ duration: 1, delay: 0.05 + i * 0.06, ease: EASE }} />
            <span className="mt-1 text-center text-[9.5px] text-white/45">{labels[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Notifications that keep arriving: the newest slides onto the top of the stack, the oldest fades away. */
function ChipStack({ chips }: { chips: { icon: React.ReactNode; text: string; color: string }[] }) {
  const [ref, t] = useTick(2200);
  const visible = [0, 1, 2].map((k) => chips[(t + chips.length - k) % chips.length]);
  return (
    <div ref={ref} className="relative flex h-full w-full items-center justify-center">
      {[220, 160, 100].map((d, i) => (
        <span key={d} className="ring-pulse absolute rounded-full border border-white/10" style={{ width: d, height: d, animationDelay: `${i * 0.6}s` }} aria-hidden />
      ))}
      <div className="relative w-full max-w-[250px]">
        <AnimatePresence initial={false}>
          {visible.map((c, i) => (
            <motion.div
              key={c.text + (t - i)}
              layout
              initial={{ opacity: 0, y: -26, scale: 1.04 }}
              animate={{ opacity: 1 - i * 0.3, y: i * 14, scale: 1 - i * 0.06 }}
              exit={{ opacity: 0, y: 40, scale: 0.85, transition: { duration: 0.3 } }}
              transition={{ duration: 0.6, ease: EASE }}
              className="absolute inset-x-0 top-0 flex items-center gap-2.5 rounded-xl border border-white/10 bg-night-800/90 px-3 py-2.5 shadow-[0_10px_24px_-14px_rgba(16,24,40,0.3)]"
              style={{ zIndex: 10 - i }}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: c.color }}>{c.icon}</span>
              <span className="truncate text-[12.5px] font-medium text-white/90">{c.text}</span>
            </motion.div>
          ))}
        </AnimatePresence>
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
        <div key={t} className={cn("absolute top-3 w-[56%] rounded-xl border border-white/10 bg-night-800/90 p-3 shadow-[0_12px_28px_-16px_rgba(16,24,40,0.3)] transition-transform duration-500", i === 0 ? "doc-fan-l left-0" : "doc-fan-r right-0")}>
          <FileText className="h-4 w-4 text-white/35" />
          <p className="mt-2 text-[11.5px] font-semibold text-white/90">{t}</p>
          <div className="mt-2 space-y-1.5">
            <span className="block h-1.5 w-full rounded-full bg-white/10" />
            <span className="block h-1.5 w-4/5 rounded-full bg-white/10" />
            <span className="block h-1.5 w-3/5 rounded-full bg-white/10" />
          </div>
        </div>
      ))}
      <span className="badge-pulse absolute top-[62px] left-[calc(50%-24px)] flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-[0_12px_28px_-8px_rgba(124,92,255,0.7)]" style={{ background: VIOLET }} title={badge}>
        <ShieldCheck className="h-6 w-6" />
      </span>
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
            <span key={k} className="orbit-counter absolute flex h-9 w-9 items-center justify-center rounded-full border-2 border-night-800 text-[11px] font-semibold text-white shadow-[0_6px_14px_-6px_rgba(16,24,40,0.4)]" style={{ left: x, top: y, background: `hsl(${n.hue} 55% 48%)` }}>
              {n.i}
            </span>
          );
        })}
      </div>
      <span className="absolute top-1/2 left-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-night-800/90 shadow-[0_10px_30px_-12px_rgba(16,24,40,0.35)]">
        <Users className="h-6 w-6 text-white/90" />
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
  const [instRef, it] = useTick(2600);
  const barSets = [[32, 44, 38, 52, 46, 71], [28, 36, 48, 42, 58, 64], [40, 34, 46, 56, 50, 78]];
  const pctSet = [46, 41, 52];
  const cohortBars = barSets[it % barSets.length];
  const paidCount = (it % 4) as number;

  return (
    <section className="relative overflow-hidden bg-night-900 text-white">
      <div className="pointer-events-none absolute top-1/4 right-[-10%] h-[520px] w-[620px] rounded-full bg-[radial-gradient(closest-side,rgba(63,209,161,0.12),transparent)]" aria-hidden />
      <div className="relative mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-xl text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] text-white sm:text-[44px]">{tx("Built for everyone around", "নতুন ব্যবসার চারপাশের")} <span className="font-display font-normal text-lime-300 italic">{tx("a new business.", "সবার জন্য।")}</span></h2>
          <p className="max-w-sm text-[15px] text-white/60">{tx("Sample data. Each card shows a piece of the real workspace that person gets.", "নমুনা ডেটা। প্রতিটি কার্ডে সেই মানুষের আসল ওয়ার্কস্পেসের একটি অংশ।")}</p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <Card i={0} href="/programmes" title={tx("For learners", "শিক্ষার্থীদের জন্য")} body={tx("Lessons, attendance and your capstone in one place, in Bangla or English.", "পাঠ, উপস্থিতি ও ক্যাপস্টোন এক জায়গায়, বাংলা বা ইংরেজিতে।")}>
            <Bars
              title={tx("This week's learning", "এই সপ্তাহের শেখা")}
              tags={[tx("+18%", "+১৮%"), tx("+9%", "+৯%"), tx("+24%", "+২৪%")]}
              labels={days}
              sets={[
                [[30, 18], [42, 22], [58, 26], [36, 20], [44, 16]],
                [[46, 20], [34, 16], [40, 18], [60, 24], [38, 14]],
                [[26, 14], [50, 24], [44, 20], [38, 16], [62, 26]],
              ]}
            />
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
            <Link href="/institutions" className="grid h-full gap-6 overflow-hidden rounded-[20px] border border-white/10 bg-white/[0.035] p-5 backdrop-blur-sm transition-shadow duration-300 group-hover:shadow-[0_0_0_1px_rgba(63,209,161,0.35),0_24px_60px_-24px_rgba(63,209,161,0.35)] sm:p-6 lg:grid-cols-[0.9fr_1.4fr]">
              <div className="flex flex-col">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-[0_10px_24px_-10px_rgba(255,106,61,0.8)]" style={{ background: CORAL }}>
                  <BadgeCheck className="h-5 w-5" />
                </span>
                <h3 className="mt-auto pt-10 text-[21px] font-semibold tracking-[-0.01em] text-white">{tx("For institutions & sponsors", "প্রতিষ্ঠান ও স্পনসরদের জন্য")}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-white/60">{tx("Every learner you fund, their offer, and whether they got a first paid order. Ready to export for your board.", "আপনার অর্থায়িত প্রতিজন শিক্ষার্থী, তাঁর অফার, আর প্রথম পরিশোধিত অর্ডার পেলেন কি না। বোর্ডের জন্য এক্সপোর্ট-প্রস্তুত।")}</p>
              </div>
              <div ref={instRef} className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 p-3.5">
                  <p className="text-[12px] font-semibold text-white/90">{tx("Your learners", "আপনার শিক্ষার্থী")}</p>
                  <ul className="mt-2.5 divide-y divide-white/[0.08]">
                    {learners.map((p, k) => (
                      <motion.li key={k} initial={reduce ? false : { opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 + k * 0.12, duration: 0.5 }} className="flex items-center gap-2.5 py-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10.5px] font-semibold text-white" style={{ background: `hsl(${p.hue} 50% 45%)` }}>{L(p.n).split(" ").map((w) => w[0]).join("")}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-medium text-white/90">{L(p.n)}</span>
                          <span className="block truncate text-[11px] text-white/45">{L(p.d)}</span>
                        </span>
                        <AnimatePresence>
                          {(reduce ? k < 2 : k < paidCount) && (
                            <motion.span key="paid" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: "spring", stiffness: 380, damping: 20 }} className="shrink-0 rounded-full bg-lime-300/15 px-1.5 py-0.5 text-[10px] font-semibold text-lime-200">
                              {tx("Paid order", "পরিশোধিত")}
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </motion.li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-white/10 p-3.5">
                  <p className="text-[12px] font-semibold text-white/90">{tx("First paid orders", "প্রথম পরিশোধিত অর্ডার")}</p>
                  <div className="relative mt-3 flex h-28 items-end gap-2">
                    {cohortBars.map((h, k) => (
                      <div key={k} className="relative flex h-full flex-1 flex-col justify-end">
                        {k === cohortBars.length - 1 && <span className="absolute -top-1 left-1/2 -translate-x-1/2 rounded bg-lime-300 px-1.5 py-0.5 text-[9.5px] font-semibold text-night-900">{num(pctSet[it % pctSet.length])}%</span>}
                        <motion.span className="block rounded-t-[4px]" style={{ background: k === cohortBars.length - 1 ? `linear-gradient(180deg, ${VIOLET}, #b9a8ff)` : "rgba(255,255,255,0.12)" }} initial={{ height: 0 }} animate={{ height: `${h}%` }} transition={{ duration: 1, delay: k * 0.07, ease: EASE }} />
                      </div>
                    ))}
                  </div>
                  <div className="mt-1 flex justify-between text-[9.5px] text-white/45">{[...months, tx("Dec", "ডিসে")].map((m) => <span key={m}>{m}</span>)}</div>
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
