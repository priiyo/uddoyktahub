"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Award, BadgeCheck, Briefcase, Check, Clock, FileText, Plus, Star, Tag, X } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { PlaceholderPanel } from "@/components/shared/dashboard";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { isPaidOrder } from "@/services/metrics";
import { sellerVerification } from "@/services/seller";
import { EntHero, Panel, Ring, FnFooter, ghostOnDark, EASE } from "@/components/ent/kit";
import { cn, uid } from "@/lib/utils";
import { SKILL_GROUPS } from "@/data/skills";

const KIND = { credential: [Award, "#c27a12"], project: [Briefcase, "#0f5c4d"], sample: [FileText, "#b04a1e"], skill: [Tag, "#3c4aa8"] } as const;

/** D07 Freelancer Dashboard: skills (A), portfolio (A), service packages (A), client opportunities (E, AP-15). */
export function FreelancerHome() {
  const { tx, L, num, dec, bdt } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  const [skill, setSkill] = useState("");
  const [grp, setGrp] = useState(SKILL_GROUPS[0].id);
  if (!user) return null;
  const items = st.portfolio.filter((p) => p.userId === user.id);
  const skills = items.filter((p) => p.kind === "skill");
  const work = items.filter((p) => p.kind !== "skill");
  const listings = st.listings.filter((l) => l.sellerId === user.id);
  const live = listings.filter((l) => l.status === "published");
  const orders = st.orders.filter((o) => o.sellerId === user.id);
  const done = orders.filter((o) => o.status === "completed").length;
  const clients = new Set(orders.map((o) => o.buyerId)).size;
  const reviewed = listings.filter((l) => l.reviews);
  const nRev = reviewed.reduce((a, l) => a + l.reviews, 0);
  const rating = nRev ? reviewed.reduce((a, l) => a + l.rating * l.reviews, 0) / nRev : 0;
  const earned = orders.filter((o) => isPaidOrder(o.status)).reduce((a, o) => a + o.amount - Math.round((o.amount * o.feePct) / 100), 0);
  const from = Math.min(...live.flatMap((l) => l.packages.map((p) => p.price)), Infinity);
  const ver = sellerVerification(user.id);
  const checks = [
    { l: tx("3 or more skills", "৩ বা বেশি দক্ষতা"), ok: skills.length >= 3, href: "#skills" },
    { l: tx("2 or more work samples", "২ বা বেশি কাজের নমুনা"), ok: work.length >= 2, href: "/app/portfolio" },
    { l: tx("A live service", "একটি সক্রিয় সেবা"), ok: live.length > 0, href: "/app/sell/listings" },
    { l: tx("Verified seller", "যাচাইকৃত বিক্রেতা"), ok: ver?.status === "approved", href: "/app/sell/onboarding" },
    { l: tx("First review", "প্রথম রিভিউ"), ok: nRev > 0, href: "/app/orders" },
  ];
  const pct = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
  const addSkill = (v?: string) => {
    const t = (v ?? skill).trim();
    if (!t) return;
    if (skills.some((s) => s.title.toLowerCase() === t.toLowerCase())) { toast.info(tx("Already listed", "আগেই আছে")); return; }
    st.add("portfolio", { id: uid("pf"), userId: user.id, kind: "skill", title: t, detail: "", createdAt: new Date().toISOString() });
    audit("portfolio.add", "skill", t);
    setSkill("");
  };
  const ini = user.name.split(" ").map((x) => x[0]).slice(0, 2).join("");
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold">D07</span>{tx("Freelancer view", "ফ্রিল্যান্সার ভিউ")}</span>}
        title={tx("This is how clients see you", "ক্লায়েন্টরা আপনাকে এভাবে দেখেন")}
        sub={tx(`${done} job${done === 1 ? "" : "s"} completed for ${clients} client${clients === 1 ? "" : "s"}. Keep your skills and samples fresh to win more work.`, `${num(clients)} জন ক্লায়েন্টের ${num(done)}টি কাজ সম্পন্ন। আরও কাজ পেতে দক্ষতা ও নমুনা হালনাগাদ রাখুন।`)}
        actions={<><Link href={`/sellers/${user.id.replace(/^u_/, "")}`}><Button variant="lime">{tx("Open public profile", "পাবলিক প্রোফাইল খুলুন")}<ArrowRight className="h-4 w-4" /></Button></Link><Link href="/app/portfolio"><Button variant="ghost" className={ghostOnDark}><Plus className="h-4 w-4" />{tx("Add work sample", "কাজের নমুনা যোগ")}</Button></Link></>}
        art={
          <motion.div initial={reduce ? false : { opacity: 0, y: 14, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: -1.5 }} transition={{ delay: 0.25, duration: 0.6, ease: EASE }} className="card-bob ml-auto max-w-[340px] rounded-2xl bg-white p-4 text-ink-900 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)]">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-studio-600 text-[16px] font-semibold text-white">{ini}</span>
              <div className="min-w-0"><p className="flex items-center gap-1 truncate text-[15px] font-semibold">{user.name}{ver?.status === "approved" && <BadgeCheck className="h-4 w-4 text-brand-600" />}</p><p className="flex items-center gap-1 text-[12px] text-ink-500"><Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />{rating ? dec(rating, 1) : "—"} · {tx(`${nRev} reviews`, `${num(nRev)}টি রিভিউ`)}</p></div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">{skills.slice(0, 4).map((s) => <span key={s.id} className="rounded-full bg-[#eaf2ee] px-2 py-0.5 text-[11.5px] font-medium text-brand-800">{s.title}</span>)}{skills.length === 0 && <span className="text-[12px] text-ink-400">{tx("No skills yet", "এখনো দক্ষতা নেই")}</span>}</div>
            <div className="mt-3 flex items-center justify-between border-t border-black/[0.06] pt-3 text-[12px]"><span className="text-ink-500">{tx("Starting from", "শুরু")}</span><span className="text-[16px] font-semibold tabular">{Number.isFinite(from) ? bdt(from) : "—"}</span></div>
          </motion.div>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <Panel icon="spark" tone="#b04a1e" title={tx("Skills", "দক্ষতা")} sub={tx("Clients search by these words.", "ক্লায়েন্ট এই শব্দ দিয়ে খোঁজেন।")}>
            <div id="skills" className="flex flex-wrap gap-2">
              <AnimatePresence initial={false}>
                {skills.map((s) => (
                  <motion.span key={s.id} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf2ee] py-1.5 pr-2 pl-3 text-[13px] font-medium text-brand-800">{s.title}<button aria-label={tx(`Remove ${s.title}`, `${s.title} সরান`)} onClick={() => { st.remove("portfolio", s.id); audit("portfolio.remove", "skill", s.title); }} className="rounded-full p-0.5 hover:bg-white"><X className="h-3 w-3" /></button></motion.span>
                ))}
              </AnimatePresence>
              {skills.length === 0 && <p className="text-[13px] text-ink-500">{tx("Add the skills clients search for.", "ক্লায়েন্ট যে দক্ষতা খোঁজে তা যোগ করুন।")}</p>}
            </div>
            <div className="mt-5 rounded-2xl border border-line bg-[#f7faf8] p-3.5">
              <p className="mb-2.5 text-[12.5px] font-semibold text-ink-800">{tx("Pick from the list", "তালিকা থেকে বাছুন")}</p>
              <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto px-1 pb-1" role="tablist">
                {SKILL_GROUPS.map((g) => (
                  <button key={g.id} role="tab" aria-selected={grp === g.id} onClick={() => setGrp(g.id)} className={cn("shrink-0 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors", grp === g.id ? "bg-night-900 text-white" : "bg-white text-ink-600 ring-1 ring-line hover:text-ink-900")}>{L(g.name)}</button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SKILL_GROUPS.find((g) => g.id === grp)!.skills.map((k) => {
                  const label = L(k);
                  const has = skills.some((s) => s.title.toLowerCase() === k.en.toLowerCase() || s.title === k.bn);
                  return (
                    <button key={k.en} disabled={has} onClick={() => addSkill(label)} className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[12.5px] font-medium transition-colors", has ? "border-transparent bg-[#eaf2ee] text-brand-700" : "border-dashed border-ink-200 bg-white text-ink-700 hover:border-brand-500 hover:text-brand-700")}>
                      {has ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}{label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-4 mb-2 text-[12.5px] font-semibold text-ink-800">{tx("Or write your own", "অথবা নিজে লিখুন")}</p>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addSkill(); }}>
                <Input list="skill-list" value={skill} onChange={(e) => setSkill(e.target.value)} placeholder={tx("e.g. Packaging design", "যেমন প্যাকেজিং ডিজাইন")} aria-label={tx("New skill", "নতুন দক্ষতা")} />
                <datalist id="skill-list">{SKILL_GROUPS.flatMap((g) => g.skills).map((k) => <option key={k.en} value={L(k)} />)}</datalist>
                <Button type="submit" variant="secondary"><Plus className="h-4 w-4" />{tx("Add", "যোগ")}</Button>
              </form>
            </div>
          </Panel>

          <Panel icon="image" tone="#b04a1e" title={tx("Work samples", "কাজের নমুনা")} action={<Link href="/app/portfolio" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("Manage", "পরিচালনা")}</Link>} delay={0.05}>
            {work.length === 0 ? <p className="text-[13px] text-ink-500">{tx("No samples yet. Add a past project or work sample.", "এখনো কোনো নমুনা নেই। আগের প্রজেক্ট বা কাজের নমুনা যোগ করুন।")}</p> : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {work.slice(0, 4).map((p, i) => { const [I, c] = KIND[p.kind]; return (
                  <motion.div key={p.id} initial={reduce ? false : { opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07, ease: EASE }} className="relative overflow-hidden rounded-2xl border border-black/[0.06] p-4">
                    <span className="absolute inset-y-0 left-0 w-1" style={{ background: c }} />
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: `${c}14`, color: c }}><I className="h-[18px] w-[18px]" /></span>
                    <p className="mt-2.5 text-[13.5px] font-semibold text-ink-900">{p.title}</p>
                    <p className="line-clamp-2 text-[12px] text-ink-500">{p.detail || p.file}</p>
                  </motion.div>); })}
              </div>
            )}
          </Panel>

          <Panel icon="layers" tone="#b04a1e" title={tx("Service packages", "সেবা প্যাকেজ")} action={<Link href="/app/sell/listings" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("Edit listings", "লিস্টিং সম্পাদনা")}</Link>} delay={0.08}>
            <div className="space-y-4">
              {listings.length === 0 && <p className="text-[13px] text-ink-500">{tx("No services yet.", "এখনো কোনো সেবা নেই।")}</p>}
              {listings.map((l) => { const max = Math.max(...l.packages.map((p) => p.price)); return (
                <div key={l.id}>
                  <div className="mb-2 flex items-start justify-between gap-2"><p className="text-[13.5px] font-semibold text-ink-900">{L(l.title)}</p><StatusBadge status={l.status} /></div>
                  <div className="grid grid-cols-3 gap-2">
                    {l.packages.map((p, i) => (
                      <div key={p.tier} className={cn("flex flex-col rounded-xl border p-3", i === 1 ? "border-brand-600/40 bg-brand-50/40" : "border-black/[0.06]")}>
                        <p className="text-[11.5px] text-ink-500">{L(p.name)}</p>
                        <p className="text-[15px] font-semibold text-ink-900 tabular">{bdt(p.price)}</p>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100"><motion.div initial={reduce ? false : { width: 0 }} whileInView={{ width: `${(p.price / max) * 100}%` }} viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.8, ease: EASE }} className="h-full rounded-full bg-brand-600" /></div>
                        <p className="mt-1.5 flex items-center gap-1 text-[11px] text-ink-400"><Clock className="h-3 w-3" />{tx(`${p.days} days`, `${num(p.days)} দিন`)}</p>
                      </div>
                    ))}
                  </div>
                </div>); })}
            </div>
          </Panel>
        </div>

        <div className="min-w-0 space-y-5">
          <Panel icon="gauge" tone="#0f5c4d" title={tx("Profile strength", "প্রোফাইলের শক্তি")} delay={0.05}>
            <div className="flex items-center gap-4">
              <Ring value={pct} size={88} stroke={8}><span className="text-[20px] font-semibold tabular">{num(pct)}%</span></Ring>
              <p className="text-[12.5px] text-ink-500">{tx("Complete profiles appear higher in search (working assumption).", "সম্পূর্ণ প্রোফাইল খোঁজে ওপরে আসে (কার্যকর অনুমান)।")}</p>
            </div>
            <ul className="mt-4 space-y-2">
              {checks.map((c) => (
                <li key={c.l}><Link href={c.href} className="flex items-center gap-2.5 text-[13px]"><span className={cn("flex h-5 w-5 items-center justify-center rounded-full", c.ok ? "bg-brand-600 text-white" : "ring-1 ring-ink-200")}>{c.ok && <Check className="h-3 w-3" />}</span><span className={c.ok ? "text-ink-500" : "font-medium text-ink-900"}>{c.l}</span></Link></li>
              ))}
            </ul>
          </Panel>
          <div className="rounded-[20px] bg-night-900 p-5 text-white">
            <p className="text-[12px] text-white/55">{tx("Earned through the platform", "প্ল্যাটফর্মে আয়")}</p>
            <p className="mt-1 text-[26px] font-semibold text-lime-300 tabular">{bdt(earned)}</p>
            <p className="mt-1 text-[12px] text-white/55">{tx("Net of platform fee, from verified paid orders. Records only, no payouts held.", "প্ল্যাটফর্ম ফি বাদে, যাচাইকৃত পরিশোধিত অর্ডার থেকে। শুধু রেকর্ড, কোনো টাকা রাখা হয় না।")}</p>
          </div>
          <PlaceholderPanel status="E" title={tx("Client opportunities", "ক্লায়েন্টের সুযোগ")} note={tx("A job board for freelancers is not in the SRS body and depends on decision AP-15. Matching RFQs are shown as the working assumption.", "ফ্রিল্যান্সারদের জব বোর্ড SRS মূল অংশে নেই এবং AP-15 সিদ্ধান্তের ওপর নির্ভর করে। মিলে যাওয়া আরএফকিউ কার্যকর অনুমান হিসেবে দেখানো।")}>
            <Link href="/app/sell/rfqs"><Button size="sm" variant="secondary">{tx("Open RFQ inbox", "আরএফকিউ ইনবক্স খুলুন")}</Button></Link>
          </PlaceholderPanel>
        </div>
      </div>
      <FnFooter id="D07" />
    </div>
  );
}
