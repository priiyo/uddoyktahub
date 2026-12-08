"use client";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, ClipboardCheck, Star, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/form";
import { SimNotice, StatusTag } from "@/components/ui/demo";
import { StatusBadge } from "@/components/shared/status";
import { toast } from "@/components/ui/toast";
import { EntHero, HeroStats, Panel, FnFooter, EASE } from "@/components/ent/kit";
import { INC_CRITERIA, incTotal } from "@/data/incubation";
import { decideApplication, ensureIncubationSeed, scoreApplication } from "@/services/incubation";
import type { IncubationApp } from "@/data/types";
import { cn } from "@/lib/utils";

type Tab = "submitted" | "shortlisted" | "accepted" | "rejected";

/** D12 reviewer side: programme manager scores applicants and decides (working assumption, AP-05). */
export function IncubationReview() {
  const { tx, num, L, date } = useI18n();
  const { role } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  const [tab, setTab] = useState<Tab>("submitted");
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { ensureIncubationSeed(); }, []);
  const apps = st.incubation.filter((a) => a.status !== "draft");
  const count = (s: Tab) => apps.filter((a) => a.status === s).length;
  const list = useMemo(() => apps.filter((a) => a.status === tab).sort((a, b) => (incTotal(b.scores) ?? -1) - (incTotal(a.scores) ?? -1)), [apps, tab]);
  const can = role === "INS";
  const cur = apps.find((a) => a.id === open);
  const TABS: { k: Tab; l: string; c: string }[] = [
    { k: "submitted", l: tx("New", "নতুন"), c: "#2f6fb0" },
    { k: "shortlisted", l: tx("Shortlisted", "শর্টলিস্ট"), c: "#7a3670" },
    { k: "accepted", l: tx("Accepted", "গৃহীত"), c: "#0f7a55" },
    { k: "rejected", l: tx("Not selected", "নির্বাচিত হয়নি"), c: "#8a8f98" },
  ];
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={<span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-px text-[10.5px] font-bold">D12</span>{tx("Incubation selection", "ইনকিউবেশন নির্বাচন")} <StatusTag status="B" refs="AP-05" /></span>}
        title={tx("Review, score and select applicants", "আবেদন দেখুন, স্কোর দিন, নির্বাচন করুন")}
        sub={tx("Score each applicant on five criteria, then shortlist, accept or decline with a note. The applicant sees the decision and gets a notification.", "পাঁচটি মানদণ্ডে স্কোর দিন, তারপর নোটসহ শর্টলিস্ট, গ্রহণ বা বাতিল করুন। আবেদনকারী সিদ্ধান্ত দেখবেন ও নোটিফিকেশন পাবেন।")}
        art={<HeroStats items={[{ l: tx("To review", "পর্যালোচনা বাকি"), v: num(count("submitted")), accent: true }, { l: tx("Shortlisted", "শর্টলিস্ট"), v: num(count("shortlisted")) }, { l: tx("Accepted", "গৃহীত"), v: num(count("accepted")) }]} />}
      />
      <SimNotice tone="info" className="mb-4">{tx("Working assumption: the SRS lists incubation only in the appendix and does not define selection criteria or weights. The five criteria below are a sample pending AP-05.", "কার্যকরী অনুমান: SRS-এ ইনকিউবেশন শুধু পরিশিষ্টে আছে, নির্বাচনের মানদণ্ড বা ওজন নেই। নিচের পাঁচটি মানদণ্ড নমুনা, AP-05 সিদ্ধান্তের অপেক্ষায়।")}</SimNotice>

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="tablist">
        {TABS.map((t) => (
          <button key={t.k} role="tab" aria-selected={tab === t.k} onClick={() => setTab(t.k)} className={cn("flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition", tab === t.k ? "border-transparent bg-night-900 text-white shadow-lg" : "border-black/[0.06] bg-surface hover:border-black/15")}>
            <span className="text-[13px] font-medium">{t.l}</span>
            <span className="rounded-full px-2 py-0.5 text-[12px] font-semibold tabular" style={{ background: tab === t.k ? "rgba(200,241,105,.18)" : `${t.c}14`, color: tab === t.k ? "#c8f169" : t.c }}>{num(count(t.k))}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {list.map((a, i) => {
          const u = st.users.find((x) => x.id === a.userId);
          const t = incTotal(a.scores);
          return (
            <motion.button key={a.id} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, ease: EASE }} onClick={() => setOpen(a.id)}
              className="group flex min-w-0 items-start gap-3 rounded-[20px] border border-black/[0.06] bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,48,42,0.04)] transition hover:-translate-y-0.5 hover:shadow-md">
              <Avatar src={u?.photo} name={u?.name ?? "?"} hue={u?.avatarHue ?? 200} size={44} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2"><p className="truncate font-semibold text-ink-900">{u ? L({ en: u.name, bn: u.nameBn }) : a.userId}</p><StatusBadge status={a.status} /></div>
                <p className="truncate text-[12px] text-ink-500">{L(a.programme)} · {u?.district}</p>
                {a.pitch && <p className="mt-1.5 line-clamp-2 text-[12.5px] text-ink-600">{a.pitch}</p>}
                <div className="mt-2.5 flex items-center gap-3 text-[11.5px] text-ink-500">
                  <span>{tx("Readiness", "প্রস্তুতি")} <b className="text-ink-800 tabular">{num(a.readinessScore)}%</b></span>
                  <span>{a.submittedAt ? date(a.submittedAt, "short") : ""}</span>
                  <span className={cn("ml-auto rounded-full px-2.5 py-0.5 font-semibold tabular", t === undefined ? "bg-gold-50 text-gold-700" : "bg-brand-50 text-brand-700")}>{t === undefined ? tx("Not scored", "স্কোর হয়নি") : `${num(t)}/100`}</span>
                </div>
              </div>
            </motion.button>
          );
        })}
        {list.length === 0 && <p className="rounded-2xl border border-dashed border-ink-200 p-8 text-center text-[13px] text-ink-500 md:col-span-2">{tx("No applicants in this list.", "এই তালিকায় কোনো আবেদন নেই।")}</p>}
      </div>

      <Panel icon="list" tone="#7a3670" title={tx("Scoring criteria (sample)", "স্কোরিং মানদণ্ড (নমুনা)")} className="mt-5">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
          {INC_CRITERIA.map((c) => (
            <div key={c.id} className="rounded-xl bg-[#eaf2ee]/70 p-3">
              <p className="text-[22px] font-semibold text-ink-900 tabular">{num(c.weight)}%</p>
              <p className="text-[12.5px] font-medium text-ink-800">{L(c.label)}</p>
              <p className="mt-0.5 text-[11.5px] text-ink-500">{L(c.hint)}</p>
            </div>
          ))}
        </div>
      </Panel>
      <FnFooter id="D12" />
      {cur && <ReviewDialog key={cur.id} a={cur} can={can} onClose={() => setOpen(null)} />}
    </div>
  );
}

function ReviewDialog({ a, can, onClose }: { a: IncubationApp; can: boolean; onClose: () => void }) {
  const { tx, num, L, dateTime } = useI18n();
  const st = useApp();
  const u = st.users.find((x) => x.id === a.userId);
  const [scores, setScores] = useState<Record<string, number>>(a.scores ?? {});
  const [note, setNote] = useState(a.reviewNote ?? "");
  const [err, setErr] = useState<string | false>(false);
  const total = incTotal(scores);
  const final = a.status === "accepted" || a.status === "rejected";
  function decide(s: "shortlisted" | "accepted" | "rejected") {
    if (total === undefined) return setErr(tx("Score all five criteria first.", "আগে পাঁচটি মানদণ্ডেই স্কোর দিন।"));
    if (s === "rejected" && note.trim().length < 10) return setErr(tx("Add a short note (10+ characters) so the applicant knows why.", "আবেদনকারী যাতে কারণ জানেন, ছোট একটি নোট লিখুন (১০+ অক্ষর)।"));
    scoreApplication(a.id, scores);
    decideApplication(a.id, s, note.trim());
    toast.success(s === "accepted" ? tx("Applicant accepted", "আবেদনকারী গৃহীত") : s === "shortlisted" ? tx("Applicant shortlisted", "আবেদনকারী শর্টলিস্টে") : tx("Applicant declined", "আবেদন বাতিল"), tx("The applicant was notified. Recorded in the audit log.", "আবেদনকারীকে জানানো হয়েছে। অডিট লগে রেকর্ড হয়েছে।"), true);
    onClose();
  }
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} size="lg" title={u ? L({ en: u.name, bn: u.nameBn }) : a.userId} description={L(a.programme)}
      footer={can && !final ? (
        <div className="flex w-full flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => { if (!Object.keys(scores).length) return setErr(tx("Pick a score for at least one criterion.", "অন্তত একটি মানদণ্ডে স্কোর দিন।")); setErr(false); scoreApplication(a.id, scores); toast.info(tx("Scores saved", "স্কোর সংরক্ষিত")); }}>{tx("Save scores", "স্কোর সংরক্ষণ")}</Button>
          <span className="flex-1" />
          <Button variant="danger-ghost" onClick={() => decide("rejected")}><ThumbsDown className="h-4 w-4" />{tx("Decline", "বাতিল")}</Button>
          {a.status === "submitted" && <Button variant="secondary" onClick={() => decide("shortlisted")}><Star className="h-4 w-4" />{tx("Shortlist", "শর্টলিস্ট")}</Button>}
          <Button onClick={() => decide("accepted")}><ThumbsUp className="h-4 w-4" />{tx("Accept", "গ্রহণ")}</Button>
        </div>
      ) : undefined}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-night-900 p-4 text-white">
          <div className="relative h-[72px] w-[72px] shrink-0">
            <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90" aria-hidden><circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="3" /><circle cx="18" cy="18" r="15.5" fill="none" stroke="#c8f169" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${((total ?? 0) / 100) * 97.4} 97.4`} style={{ transition: "stroke-dasharray .5s" }} /></svg>
            <span className="absolute inset-0 flex items-center justify-center text-[17px] font-semibold tabular">{total === undefined ? "—" : num(total)}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-white/60">{tx("Weighted score out of 100", "১০০-এর মধ্যে ওজনযুক্ত স্কোর")}</p>
            <p className="text-[13.5px]">{tx("Readiness from Business Studio", "বিজনেস স্টুডিও থেকে প্রস্তুতি")}: <b className="text-lime-300 tabular">{num(a.readinessScore)}%</b></p>
            <div className="mt-1"><StatusBadge status={a.status} /></div>
          </div>
        </div>
        {a.pitch && <div className="rounded-xl border border-black/[0.06] bg-[#f6f9f7] p-3 text-[13px] text-ink-700"><p className="mb-1 text-[11.5px] font-semibold tracking-wide text-ink-400 uppercase">{tx("Pitch", "পিচ")}</p>{a.pitch}</div>}

        <ul className="space-y-2">
          {INC_CRITERIA.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-black/[0.06] p-3">
              <div className="min-w-0 flex-1"><p className="text-[13.5px] font-medium text-ink-900">{L(c.label)} <span className="text-[11.5px] font-normal text-ink-400">· {num(c.weight)}%</span></p><p className="text-[11.5px] text-ink-500">{L(c.hint)}</p></div>
              <div className="flex gap-1" role="radiogroup" aria-label={L(c.label)}>
                {[1, 2, 3, 4, 5].map((v) => (
                  <button key={v} role="radio" aria-checked={scores[c.id] === v} disabled={!can || final} onClick={() => { setErr(false); setScores({ ...scores, [c.id]: v }); }}
                    className={cn("h-9 w-9 rounded-lg text-[13px] font-semibold tabular transition", (scores[c.id] ?? 0) >= v ? "bg-brand-600 text-white" : "bg-ink-50 text-ink-500 hover:bg-ink-100", (!can || final) && "cursor-default")}>{num(v)}</button>
                ))}
              </div>
            </li>
          ))}
        </ul>

        {can && !final ? (
          <Field label={tx("Note to applicant", "আবেদনকারীর জন্য নোট")} hint={tx("Required when declining. Shown to the applicant.", "বাতিল করলে আবশ্যক। আবেদনকারী দেখবেন।")} error={err} htmlFor="incnote">
            <Textarea id="incnote" rows={3} value={note} onChange={(e) => { setErr(false); setNote(e.target.value); }} />
          </Field>
        ) : a.reviewNote ? <p className="rounded-xl bg-[#eaf2ee] p-3 text-[13px] text-ink-700"><b>{tx("Decision note", "সিদ্ধান্তের নোট")}:</b> {a.reviewNote}</p> : null}

        {(a.history?.length ?? 0) > 0 && (
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-ink-500"><ClipboardCheck className="h-3.5 w-3.5" />{tx("Review history", "পর্যালোচনার ইতিহাস")}</p>
            <ol className="space-y-1.5 border-l-2 border-ink-100 pl-3">
              {[...(a.history ?? [])].reverse().map((h, i) => (
                <li key={i} className="text-[12px] text-ink-600"><span className="mr-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-ink-100 align-middle">{h.status === "rejected" ? <X className="h-3 w-3" /> : <Check className="h-3 w-3" />}</span><b className="text-ink-800">{h.status}</b> · {dateTime(h.at)} · {st.users.find((x) => x.id === h.by)?.name ?? h.by}{h.note ? ` · ${h.note}` : ""}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </Dialog>
  );
}
