"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Briefcase, Check, Laptop, Package, Rocket, Store } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { cn, uid, daysFromNow } from "@/lib/utils";
import type { EntProfile } from "@/data/types";

type P = EntProfile["pathways"][number];
/** E-02 pathway selection (FR-ENT-002): one or more pathways; generates action-plan tasks (FR-ENT-004). */
export default function Pathways() {
  const { tx } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const router = useRouter();
  const prof = st.entProfiles.find((p) => p.id === user?.id);
  const [sel, setSel] = useState<P[]>(prof?.pathways ?? []);
  const opts: { k: P; icon: typeof Store; t: string; d: string; course: string }[] = [
    { k: "service", icon: Briefcase, t: tx("Service business", "সেবা ব্যবসা"), d: tx("Sell your time and skill: design, repair, bookkeeping…", "সময় ও দক্ষতা বিক্রি: ডিজাইন, মেরামত, হিসাবরক্ষণ…"), course: "c_found" },
    { k: "product", icon: Package, t: tx("Product business", "পণ্য ব্যবসা"), d: tx("Make or source goods: crafts, food, textiles…", "পণ্য তৈরি বা সংগ্রহ: হস্তশিল্প, খাদ্য, বস্ত্র…"), course: "c_brand" },
    { k: "freelance", icon: Laptop, t: tx("Freelancing", "ফ্রিল্যান্সিং"), d: tx("Package skills for local and online clients", "স্থানীয় ও অনলাইন ক্লায়েন্টের জন্য দক্ষতা প্যাকেজ"), course: "c_freelance" },
    { k: "sme-digital", icon: Store, t: tx("SME digitisation", "এসএমই ডিজিটালাইজেশন"), d: tx("Take an existing shop online with books and payments", "খাতা ও পেমেন্টসহ চলমান দোকানকে অনলাইনে আনুন"), course: "c_finance" },
    { k: "startup", icon: Rocket, t: tx("Startup", "স্টার্টআপ"), d: tx("A scalable idea that may need incubation", "সম্প্রসারণযোগ্য ধারণা, ইনকিউবেশন লাগতে পারে"), course: "c_found" },
  ];
  if (!user) return null;
  function save() {
    if (!sel.length) return toast.error(tx("Pick at least one pathway", "অন্তত একটি পথ বাছুন"));
    if (prof) st.patch("entProfiles", prof.id, { pathways: sel });
    const added = opts.filter((o) => sel.includes(o.k) && !(prof?.pathways ?? []).includes(o.k));
    added.forEach((o, i) => {
      const c = st.courses.find((x) => x.id === o.course)!;
      st.add("tasks", { id: uid("tk"), userId: user!.id, title: { en: `Start “${c.title.en}”`, bn: `“${c.title.bn}” শুরু করুন` }, due: daysFromNow(3 + i * 2), done: false, href: `/programmes/${c.slug}`, source: "plan" });
    });
    audit("pathway.select", "ent_profile", user!.id, { detail: sel.join(",") });
    toast.success(tx("Pathways saved", "পথ সংরক্ষিত"), added.length ? tx(`${added.length} new task(s) added to your action plan`, `কর্মপরিকল্পনায় ${added.length}টি নতুন কাজ যোগ হয়েছে`) : undefined);
    router.push("/app/start");
  }
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader crumbs={[{ label: tx("Home", "হোম"), href: "/app/start" }, { label: tx("Pathways", "পথ") }]} title={tx("Choose your pathway", "আপনার পথ বেছে নিন")} subtitle={tx("Select one or more. We'll recommend courses and tasks for each.", "এক বা একাধিক বাছুন। প্রতিটির জন্য কোর্স ও কাজ সুপারিশ করা হবে।")} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {opts.map((o, i) => {
          const on = sel.includes(o.k);
          return (
            <motion.button key={o.k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileTap={{ scale: 0.98 }} onClick={() => setSel(on ? sel.filter((x) => x !== o.k) : [...sel, o.k])} aria-pressed={on}
              className={cn("relative flex items-start gap-4 rounded-xl border bg-surface p-5 text-left transition-all", on ? "border-brand-500 shadow-[0_0_0_3px_rgba(29,122,101,0.14)]" : "border-line hover:border-line-strong hover:shadow-raised")}>
              <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors", on ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-500")}><o.icon className="h-5 w-5" /></span>
              <span><span className="block text-[15px] font-semibold">{o.t}</span><span className="mt-1 block text-[13px] text-ink-500">{o.d}</span></span>
              {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white"><Check className="h-3 w-3" strokeWidth={3} /></motion.span>}
            </motion.button>
          );
        })}
      </div>
      <div className="mt-6 flex justify-end"><Button size="lg" onClick={save}>{tx("Save pathways", "পথ সংরক্ষণ")}</Button></div>
    </div>
  );
}
