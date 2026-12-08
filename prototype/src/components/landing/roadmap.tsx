"use client";
import Link from "next/link";
import { ArrowUpRight, Bot, Briefcase, Download, HandCoins, Package, Rocket, Store } from "lucide-react";
import { useI18n } from "@/i18n";
import { useApp } from "@/store";
import { cn } from "@/lib/utils";

type Stage = "live" | "sample" | "app" | "phase2" | "phase3" | "soon";

/**
 * "What's live and what's next" (QA report G1, G3, G5, G6): one honest view of scope.
 * Stages are a working plan for this prototype, not an approved release schedule.
 */
export function LandingRoadmap() {
  const { tx, num } = useI18n();
  const ai = useApp((s) => s.courses.filter((c) => c.category === "ai" && c.status === "published").length);
  const tag: Record<Stage, [string, string]> = {
    live: [tx("Live in demo", "ডেমোতে চালু"), "bg-emerald-100 text-emerald-800"],
    sample: [tx("Sample", "নমুনা"), "bg-gold-100 text-ink-900"],
    app: [tx("Inside the app", "অ্যাপের ভেতরে"), "bg-sky-100 text-sky-800"],
    phase2: [tx("Phase 2 preview", "ধাপ ২ প্রিভিউ"), "bg-violet-100 text-violet-800"],
    phase3: [tx("Phase 3 preview", "ধাপ ৩ প্রিভিউ"), "bg-violet-100 text-violet-800"],
    soon: [tx("Coming soon", "শীঘ্রই আসছে"), "bg-ink-100 text-ink-700"],
  };
  const items: { icon: typeof Bot; t: string; d: string; s: Stage; href?: string }[] = [
    { icon: Store, t: tx("Services marketplace", "সেবা মার্কেটপ্লেস"), d: tx("Hire, pay, get delivery.", "ভাড়া করুন, পরিশোধ, ডেলিভারি।"), s: "live", href: "/marketplace" },
    { icon: Bot, t: tx("AI entrepreneurship track", "এআই উদ্যোক্তা ট্র্যাক"), d: tx(`${ai} of 10 courses`, `১০টির মধ্যে ${num(ai)}টি কোর্স`), s: "sample", href: "/programmes?cat=ai" },
    { icon: Briefcase, t: tx("Corporate training", "কর্পোরেট প্রশিক্ষণ"), d: tx("Staff cohorts for companies.", "কোম্পানির কর্মীদের ব্যাচ।"), s: "sample", href: "/institutions#corporate" },
    { icon: Rocket, t: tx("Incubation and mentors", "ইনকিউবেশন ও মেন্টর"), d: tx("Apply, get scored, book mentors.", "আবেদন, স্কোরিং, মেন্টর বুকিং।"), s: "app", href: "/login" },
    { icon: Package, t: tx("Product marketplace", "পণ্য মার্কেটপ্লেস"), d: tx("Physical goods, delivered.", "সরাসরি পণ্য, ডেলিভারিসহ।"), s: "phase2", href: "/marketplace" },
    { icon: Download, t: tx("Digital goods", "ডিজিটাল পণ্য"), d: tx("Templates and downloads.", "টেমপ্লেট ও ডাউনলোড।"), s: "phase3", href: "/marketplace" },
    { icon: HandCoins, t: tx("Investor network", "বিনিয়োগকারী নেটওয়ার্ক"), d: tx("Meet investors after incubation.", "ইনকিউবেশনের পর বিনিয়োগকারীর সাথে।"), s: "soon" },
  ];
  return (
    <section aria-labelledby="roadmap-h" className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
      <h2 id="roadmap-h" className="text-[26px] leading-tight font-semibold tracking-[-0.03em] text-ink-900 sm:text-[34px]">{tx("What's live, what's next", "কী চালু, এরপর কী")}</h2>
      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((it) => {
          const [label, cls] = tag[it.s];
          const body = (
            <>
              <div className="flex items-start justify-between gap-2">
                <it.icon className="h-5 w-5 text-brand-600" aria-hidden />
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", cls)}>{label}</span>
              </div>
              <p className="mt-3 text-[15px] font-semibold text-ink-900">{it.t}</p>
              <p className="mt-0.5 text-[13px] text-ink-500">{it.d}</p>
              {it.href && <ArrowUpRight className="absolute right-3 bottom-3 h-4 w-4 text-ink-300 transition-colors group-hover:text-brand-600" aria-hidden />}
            </>
          );
          return (
            <li key={it.t} className="min-w-0">
              {it.href ? (
                <Link href={it.href} className="group relative block h-full rounded-2xl border border-black/[0.06] bg-white p-4 transition-shadow hover:shadow-raised">{body}</Link>
              ) : (
                <div className="relative h-full rounded-2xl border border-dashed border-black/15 bg-white/60 p-4">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
