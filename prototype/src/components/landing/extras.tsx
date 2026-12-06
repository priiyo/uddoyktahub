"use client";
import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight, BadgeCheck, CreditCard, Handshake, Languages, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import { useI18n } from "@/i18n";
import { Cover } from "@/components/shared/cards";
import { PHOTOS } from "@/data/photos";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Trust strip: payment methods and platform promises, staggered in; partner slots are placeholders pending approval. */
export function LandingTrust() {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const items = [
    { icon: Smartphone, t: "bKash", c: "#d12053" },
    { icon: Smartphone, t: "Nagad", c: "#ec6b1d" },
    { icon: CreditCard, t: tx("Visa and Mastercard", "ভিসা ও মাস্টারকার্ড"), c: "#1a3b8a" },
    { icon: BadgeCheck, t: tx("Every seller checked", "প্রতিটি বিক্রেতা যাচাইকৃত"), c: "#1d7340" },
    { icon: Languages, t: tx("Bangla first", "বাংলা আগে"), c: "#3c4aa8" },
    { icon: Wallet, t: tx("No wallet, ever", "কোনো ওয়ালেট নেই"), c: "#0f5c4d" },
    { icon: ShieldCheck, t: tx("Paid only on provider confirmation", "প্রোভাইডার নিশ্চিত করলেই পরিশোধিত"), c: "#7a3670" },
  ];
  return (
    <section className="bg-canvas">
      <div className="mx-auto max-w-[1240px] px-4 pt-14 sm:px-6">
        <div className="rounded-[24px] border border-black/[0.06] bg-white px-5 py-6 shadow-[0_18px_40px_-30px_rgba(16,48,42,0.35)] sm:px-8">
          <p className="text-center text-[13px] font-medium text-ink-500">{tx("Payments and promises you can check", "যে পেমেন্ট ও প্রতিশ্রুতি যাচাই করা যায়")}</p>
          <ul className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            {items.map((it, k) => (
              <motion.li
                key={k}
                initial={reduce ? false : { opacity: 0, y: 12, scale: 0.95 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: k * 0.07, duration: 0.5, ease: EASE }}
                whileHover={reduce ? undefined : { y: -3 }}
                className="flex items-center gap-2 rounded-full border border-black/[0.06] bg-[#f6f8f7] py-1.5 pr-3.5 pl-1.5 text-[13.5px] font-medium text-ink-800"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full text-white" style={{ background: it.c }}><it.icon className="h-3.5 w-3.5" /></span>
                {it.t}
              </motion.li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 border-t border-dashed border-black/[0.08] pt-5">
            <span className="flex items-center gap-1.5 text-[12.5px] text-ink-500"><Handshake className="h-3.5 w-3.5" /> {tx("Partners", "অংশীদার")}</span>
            {[1, 2, 3, 4].map((n) => (
              <motion.span
                key={n}
                initial={reduce ? false : { opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.5 + n * 0.08, duration: 0.5 }}
                className="rounded-lg border border-dashed border-ink-200 px-4 py-1.5 text-[12px] text-ink-400"
              >
                {tx("Partner logo", "অংশীদারের লোগো")} {n}
              </motion.span>
            ))}
            <span className="text-[11.5px] text-ink-400">{tx("Names pending agreement", "নাম চুক্তি সাপেক্ষে")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Full-width photo band with slow zoom and scroll parallax: breathing space between card-heavy sections. */
export function LandingPhotoBand() {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["-8%", "8%"]);
  return (
    <section className="bg-canvas">
      <div className="mx-auto max-w-[1400px] px-3 py-6 sm:px-6">
        <div ref={ref} className="relative h-[340px] overflow-hidden rounded-[28px] sm:h-[440px] lg:h-[520px]">
          <motion.div className="absolute -inset-y-[10%] inset-x-0" style={{ y }}>
            <div className="kenburns h-full w-full">
              <Cover hue={155} seed={7} photo={PHOTOS.bdOffice} width={1600} className="h-full w-full" />
            </div>
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-r from-[#0c2620]/80 via-[#0c2620]/40 to-transparent" aria-hidden />
          <div className="relative flex h-full max-w-2xl flex-col justify-end p-6 sm:p-10 lg:p-14">
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 24, filter: "blur(8px)" }}
              whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.9, ease: EASE }}
              className="text-[28px] leading-[1.15] font-semibold tracking-[-0.02em] text-white sm:text-[40px]"
            >
              {tx("Success here is counted in", "এখানে সাফল্য গোনা হয়")} <span className="font-display font-normal text-lime-300 italic">{tx("paid orders,", "পরিশোধিত অর্ডারে,")}</span> {tx("not certificates.", "সার্টিফিকেটে নয়।")}
            </motion.p>
            <motion.p initial={reduce ? false : { opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.4, duration: 0.8 }} className="mt-3 text-[14px] text-white/75">
              {tx("Dhaka office scene. Photo: Musemind on Unsplash.", "ঢাকার অফিসের দৃশ্য। ছবি: Musemind, Unsplash।")}
            </motion.p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Big CTA banner in the lime accent, with drifting rings and a shine sweep. */
export function LandingCtaBanner() {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  return (
    <section className="bg-canvas">
      <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 30, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, ease: EASE }}
          className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-lime-300 via-[#b8ec7a] to-mint-400 px-6 py-12 text-night-900 sm:px-12 sm:py-16"
        >
          <span className="cta-ring pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full border-[28px] border-white/25" aria-hidden />
          <span className="cta-ring-slow pointer-events-none absolute -bottom-28 left-[30%] h-64 w-64 rounded-full border-[20px] border-night-900/[0.06]" aria-hidden />
          <span className="cta-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent" aria-hidden />
          <div className="relative grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-center">
            <div>
              <h2 className="text-[32px] leading-[1.05] font-semibold tracking-[-0.03em] sm:text-[48px]">
                {tx("Ready for the first", "প্রথম")} <span className="font-display font-normal italic">{tx("paid order?", "পরিশোধিত অর্ডারের জন্য প্রস্তুত?")}</span>
              </h2>
              <p className="mt-3 max-w-lg text-[15.5px] leading-relaxed text-night-900/75">
                {tx("Learners join a cohort near them. Institutions and companies fund one and watch the outcomes arrive.", "শিক্ষার্থীরা কাছের একটি ব্যাচে যোগ দেন। প্রতিষ্ঠান ও কোম্পানি একটি ব্যাচে অর্থায়ন করে ফলাফল দেখে।")}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row md:flex-col md:items-end">
              <Link href="/programmes" className="group inline-flex items-center justify-center gap-2 rounded-full bg-night-900 px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_30px_-12px_rgba(16,48,42,0.7)] transition hover:bg-night-800">
                {tx("Start your cohort", "আপনার ব্যাচ শুরু করুন")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link href="/institutions" className="group inline-flex items-center justify-center gap-2 rounded-full border border-night-900/20 bg-white/50 px-6 py-3.5 text-[15px] font-semibold text-night-900 backdrop-blur transition hover:bg-white/80">
                {tx("Become a sponsor", "স্পনসর হোন")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
