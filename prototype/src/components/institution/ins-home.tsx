"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, FileText, GraduationCap, Plus } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession, useOrgName } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { PlaceholderPanel } from "@/components/shared/dashboard";
import { EmptyState } from "@/components/ui/empty";
import { programmeMetrics } from "@/services/outcomes";
import { EntHero, Panel, Ring, FnFooter, ghostOnDark, EASE } from "@/components/ent/kit";

/** D03 Institution / Programme dashboard: programme setup, cohorts, beneficiaries, budgets (C), performance. */
export function InstitutionHome() {
  const { tx, L, num, bdt, date } = useI18n();
  const { org } = useSession();
  const orgName = useOrgName();
  const st = useApp();
  const reduce = useReducedMotion();
  const progs = st.programmes.filter((p) => p.orgId === org?.id);
  const m = programmeMetrics(st, progs.map((p) => p.id));
  const target = progs.reduce((a, p) => a + p.target, 0);
  const steps = [
    { l: tx("Enrolled", "নিবন্ধিত"), v: m.enrolled },
    { l: tx("Completed course", "কোর্স সম্পন্ন"), v: m.completed },
    { l: tx("Certified", "সনদপ্রাপ্ত"), v: m.certified },
    { l: tx("Listing live", "লিস্টিং প্রকাশ"), v: m.listed },
    { l: tx("First verified sale", "প্রথম যাচাইকৃত বিক্রি"), v: m.firstTxn },
  ];
  const top = Math.max(1, steps[0].v);
  const districts = Object.entries(m.byDistrict).sort((a, b) => b[1] - a[1]);
  const maxD = Math.max(1, ...districts.map((d) => d[1]));
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold">D03</span>{orgName(org?.id)}</span>}
        title={tx(`${m.firstTxn} of ${m.enrolled} beneficiaries made a first verified sale`, `${num(m.enrolled)} জনের মধ্যে ${num(m.firstTxn)} জন প্রথম যাচাইকৃত বিক্রি করেছেন`)}
        sub={tx(`Programmes you fund or run. Target ${target} beneficiaries. A sale counts only when the payment provider confirms it.`, `আপনার অর্থায়িত বা পরিচালিত কর্মসূচি। লক্ষ্য ${num(target)} জন। পেমেন্ট প্রোভাইডার নিশ্চিত করলে তবেই বিক্রি গণ্য।`)}
        actions={<><Link href="/app/institution/reports"><Button variant="lime"><FileText className="h-4 w-4" />{tx("Sponsor report", "স্পনসর রিপোর্ট")}</Button></Link><Link href="/app/institution/programmes?new=1"><Button variant="ghost" className={ghostOnDark}><Plus className="h-4 w-4" />{tx("New programme", "নতুন কর্মসূচি")}</Button></Link></>}
        art={
          <div className="space-y-2.5">
            {steps.map((s, i) => (
              <div key={i}>
                <div className="flex items-baseline justify-between text-[12px]"><span className={i === steps.length - 1 ? "text-white" : "text-white/70"}>{s.l}</span><span className={`text-[15px] font-semibold tabular ${i === steps.length - 1 ? "text-lime-300" : ""}`}>{num(s.v)}</span></div>
                <div className="mt-1 h-2 rounded-full bg-white/[0.08]"><motion.div initial={reduce ? false : { width: 0 }} animate={{ width: `${Math.max(2, (s.v / top) * 100)}%` }} transition={{ delay: 0.2 + i * 0.12, duration: 0.8, ease: EASE }} className={`h-full rounded-full ${i === steps.length - 1 ? "bg-lime-300" : "bg-mint-400/70"}`} /></div>
              </div>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
        <Panel icon="layers" tone="#7a3670" title={tx("Programmes", "কর্মসূচি")} action={<Link href="/app/institution/programmes" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("Manage", "পরিচালনা")}</Link>}>
          {progs.length === 0 ? <EmptyState kind="growth" title={tx("No programmes yet", "এখনো কোনো কর্মসূচি নেই")} /> : (
            <ul className="space-y-3">
              {progs.map((p, i) => {
                const pm = programmeMetrics(st, [p.id]);
                const bars = [[tx("Beneficiaries vs target", "উপকারভোগী বনাম লক্ষ্য"), pm.enrolled / Math.max(1, p.target), `${num(pm.enrolled)}/${num(p.target)}`, "#0f5c4d"], [tx("Budget used (sample)", "বাজেট ব্যবহৃত (নমুনা)"), p.spent / Math.max(1, p.budget), `${bdt(p.spent)} / ${bdt(p.budget)}`, "#c27a12"]] as const;
                return (
                  <li key={p.id}><Link href={`/app/institution/programmes?open=${p.id}`} className="group block rounded-2xl border border-black/[0.06] p-4 transition hover:bg-[#f3f7f4]">
                    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-semibold text-ink-900">{L(p.name)}</p><p className="text-[12px] text-ink-500">{date(p.startDate, "short")} – {date(p.endDate, "short")} · {p.districts.join(", ")}</p></div><span className="flex items-center gap-2"><StatusBadge status={p.status} /><ArrowRight className="h-4 w-4 text-ink-300 transition-transform group-hover:translate-x-0.5" /></span></div>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {bars.map(([l, f, v, c], k) => (
                        <div key={k}>
                          <div className="flex justify-between text-[11.5px]"><span className="text-ink-500">{l}</span><span className="text-ink-700 tabular">{v}</span></div>
                          <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-100"><motion.div initial={reduce ? false : { width: 0 }} whileInView={{ width: `${Math.min(100, f * 100)}%` }} viewport={{ once: true }} transition={{ delay: i * 0.1 + k * 0.1, duration: 0.9, ease: EASE }} className="h-full rounded-full" style={{ background: c }} /></div>
                        </div>
                      ))}
                    </div>
                  </Link></li>
                );
              })}
            </ul>
          )}
        </Panel>
          <Link href={`/app/institution/cohorts/${m.cohorts[0]?.id ?? ""}/learners`} className="flex items-center gap-3 rounded-[20px] bg-night-900 p-5 text-white transition hover:bg-night-800">
            <GraduationCap className="h-7 w-7 text-lime-300" />
            <span className="flex-1"><b className="block text-[14px] font-semibold">{tx("Invite beneficiaries in bulk", "একসঙ্গে উপকারভোগী আমন্ত্রণ")}</b><span className="text-[12px] text-white/60">{tx("Upload a CSV or add learners to a cohort.", "CSV আপলোড করুন বা ব্যাচে শিক্ষার্থী যোগ করুন।")}</span></span>
            <ArrowRight className="h-4 w-4 text-lime-300" />
          </Link>
        </div>
        <div className="min-w-0 space-y-5">
          <Panel icon="heart" tone="#3c4aa8" title={tx("Learning health", "শেখার অবস্থা")} delay={0.05}>
            <div className="flex justify-around">
              <div className="text-center"><Ring value={m.progress} size={84} stroke={8}><span className="text-[16px] font-semibold tabular">{num(m.progress)}%</span></Ring><p className="mt-1.5 text-[12px] text-ink-500">{tx("Avg progress", "গড় অগ্রগতি")}</p></div>
              <div className="text-center"><Ring value={m.attendance} size={84} stroke={8} color="#3c4aa8" track="#e6e8f5"><span className="text-[16px] font-semibold tabular">{num(m.attendance)}%</span></Ring><p className="mt-1.5 text-[12px] text-ink-500">{tx("Avg attendance", "গড় উপস্থিতি")}</p></div>
            </div>
          </Panel>
          <Panel icon="map" tone="#7a3670" title={tx("Beneficiaries by district", "জেলাভিত্তিক উপকারভোগী")} delay={0.08}>
            <ul className="space-y-2.5">
              {districts.map(([d, v], i) => (
                <li key={d} className="flex items-center gap-3 text-[12.5px]">
                  <span className="w-20 shrink-0 truncate text-ink-600">{d}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-100"><motion.div initial={reduce ? false : { width: 0 }} whileInView={{ width: `${(v / maxD) * 100}%` }} viewport={{ once: true }} transition={{ delay: i * 0.08, duration: 0.8, ease: EASE }} className="h-full rounded-full bg-inst-600" /></div>
                  <span className="w-6 text-right font-medium tabular">{num(v)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
      <div className="mt-5"><PlaceholderPanel status="C" title={tx("Budget tracking", "বাজেট ট্র্যাকিং")} note={tx("Budget and spend figures are static sample values. Budget management is UI-only (App F 'budgets' = C); no SRS FR defines it.", "বাজেট ও খরচ স্থির নমুনা মান। বাজেট ব্যবস্থাপনা শুধু UI (App F 'budgets' = C); SRS-এ কোনো FR নেই।")} /></div>
      <FnFooter id="D03" />
    </div>
  );
}
