"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Flag, Send, ThumbsDown, ThumbsUp } from "lucide-react";
import { useApp } from "@/store";
import { aiQuotaReached } from "@/services/studio";
import { AI_EXAMPLES, aiUsedToday, askAssistant, redact, reportAi } from "@/services/assistant";
import { AiMark, quotaToast } from "@/components/shared/ai-mark";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { DemoBadge } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { cn, uid } from "@/lib/utils";

const INTRO_KEY = "uh-ai-intro-seen";

/** First-use intro: what the assistant is, in three plain steps. Shown once per device. */
export function AiIntro({ onDone, compact }: { onDone: () => void; compact?: boolean }) {
  const { tx } = useI18n();
  const steps = [
    { t: tx("Ask in your own words", "নিজের ভাষায় জিজ্ঞেস করুন"), d: tx("Bangla or English. About a lesson, a word you don't understand, or what to do next.", "বাংলা বা ইংরেজিতে। কোনো পাঠ, না বোঝা কোনো শব্দ, বা এরপর কী করবেন।") },
    { t: tx("Read the answer as advice", "উত্তরকে পরামর্শ হিসেবে নিন"), d: tx("It explains and suggests. It can be wrong, so check with your trainer when it matters.", "এটি বোঝায় ও পরামর্শ দেয়। ভুলও হতে পারে, তাই জরুরি হলে প্রশিক্ষকের সঙ্গে মিলিয়ে নিন।") },
    { t: tx("You stay in charge", "সিদ্ধান্ত আপনার"), d: tx("It never submits work, publishes, or pays for you. Mark answers helpful or report a wrong one.", "এটি কখনো আপনার হয়ে কাজ জমা, প্রকাশ বা পেমেন্ট করে না। উত্তর সহায়ক বলুন বা ভুল হলে রিপোর্ট করুন।") },
  ];
  return (
    <div className={cn("rounded-2xl border border-brand-200 bg-brand-50/70 p-4", compact && "p-3.5")}>
      <p className="flex items-center gap-2 text-[13.5px] font-semibold text-ink-900"><AiMark className="h-5 w-5 text-brand-700" />{tx("How the assistant works", "সহকারী কীভাবে কাজ করে")}</p>
      <ol className="mt-3 space-y-2.5">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[12px] font-bold text-white">{i + 1}</span>
            <span className="min-w-0"><span className="block text-[13px] font-semibold text-ink-900">{s.t}</span><span className="block text-[12.5px] leading-relaxed text-ink-600">{s.d}</span></span>
          </li>
        ))}
      </ol>
      <Button size="sm" className="mt-3.5" onClick={onDone}>{tx("Got it, let me ask", "বুঝেছি, জিজ্ঞেস করি")}</Button>
    </div>
  );
}

type Msg = { id: string; who: "me" | "ai"; text: string; logId?: string; rated?: "up" | "down"; reported?: boolean; hid?: boolean };

/** SIM-14 learning assistant (FR-AI-001..008). Advisory only: canned DEMO replies, labelled, redacted, logged, reportable. */
export function AiTutor({ context, seed, tall }: { context: string; seed?: string | null; tall?: boolean }) {
  const { tx, L, num, lang } = useI18n();
  const { user } = useSession();
  const quota = useApp((s) => s.config.aiQuotaPerDay);
  const logs = useApp((s) => s.aiLogs);
  const used = user ? aiUsedToday(user.id) : 0;
  void logs;
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [intro, setIntro] = useState(false);
  const [reporting, setReporting] = useState<string | null>(null);
  const seeded = useRef<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { try { setIntro(!localStorage.getItem(INTRO_KEY)); } catch { /* private mode */ } }, []);
  function doneIntro() { try { localStorage.setItem(INTRO_KEY, "1"); } catch { /* ignore */ } setIntro(false); }
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [msgs.length, busy]);

  async function send(raw: string) {
    const text = raw.trim();
    if (!text || !user || busy) return;
    if (aiQuotaReached(user.id)) return quotaToast();
    if (intro) doneIntro();
    const r = redact(text);
    setQ("");
    setMsgs((m) => [...m, { id: uid("m"), who: "me", text: r.text, hid: r.changed }]);
    setBusy(true);
    const res = await askAssistant(user.id, context, text, lang);
    setMsgs((m) => [...m, { id: uid("m"), who: "ai", text: res.out, logId: res.id }]);
    setBusy(false);
  }
  useEffect(() => {
    if (seed && user && seeded.current !== seed) { seeded.current = seed; send(seed); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, user]);

  function rate(m: Msg, good: boolean) {
    useApp.getState().patch("aiLogs", m.logId!, { accepted: good });
    setMsgs((all) => all.map((x) => (x.id === m.id ? { ...x, rated: good ? "up" : "down" } : x)));
  }
  function report(m: Msg, reason: string) {
    reportAi(m.logId!, reason);
    setMsgs((all) => all.map((x) => (x.id === m.id ? { ...x, reported: true } : x)));
    setReporting(null);
    toast.success(tx("Report sent", "রিপোর্ট পাঠানো হয়েছে"), tx("The AI review team will check this answer.", "এআই পর্যালোচনা দল উত্তরটি দেখবে।"));
  }
  const REASONS = [tx("Wrong or misleading", "ভুল বা বিভ্রান্তিকর"), tx("Unsafe or offensive", "অনিরাপদ বা আপত্তিকর"), tx("Not about my question", "প্রশ্নের সঙ্গে মিল নেই")];

  return (
    <div className={cn("flex h-full min-h-0 flex-col", tall && "min-h-[520px]")}>
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-night-900"><AiMark dark className="h-5 w-5" /></span>
        <div className="min-w-0">
          <p className="text-[13.5px] font-semibold text-ink-900">{tx("Learning assistant", "শেখার সহকারী")}</p>
          <p className="text-[11.5px] text-ink-500">{tx(`${used} of ${quota} questions used today`, `আজ ${num(quota)}টির মধ্যে ${num(used)}টি প্রশ্ন ব্যবহার হয়েছে`)}</p>
        </div>
        <DemoBadge className="ml-auto" label="AI · DEMO" />
      </div>

      <div className="scrollbar-thin min-h-0 flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {intro && msgs.length === 0 && <AiIntro onDone={doneIntro} compact />}
        {msgs.length === 0 && (
          <div>
            <p className="text-[12.5px] font-medium text-ink-500">{tx("Try one of these:", "এগুলোর একটি চেষ্টা করুন:")}</p>
            <div className="mt-2 flex flex-col gap-2">
              {AI_EXAMPLES.map((ex) => (
                <button key={ex.key} type="button" onClick={() => send(L(ex))} className="rounded-xl border border-line bg-surface px-3 py-2 text-left text-[13px] text-ink-800 transition-colors hover:border-brand-300 hover:bg-brand-50">{L(ex)}</button>
              ))}
            </div>
          </div>
        )}
        <AnimatePresence initial={false}>
          {msgs.map((m) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={m.who === "me" ? "ml-8" : "mr-4"}>
              {m.who === "me" ? (
                <div className="rounded-2xl rounded-br-sm bg-brand-600 px-3 py-2 text-[13px] text-white">
                  {m.text}
                  {m.hid && <span className="mt-1 block text-[11px] text-white/75">{tx("We hid long numbers (phone, NID, account) before asking.", "জিজ্ঞেস করার আগে লম্বা নম্বর (ফোন, এনআইডি, অ্যাকাউন্ট) লুকানো হয়েছে।")}</span>}
                </div>
              ) : (
                <div className="rounded-2xl rounded-bl-sm border border-line bg-surface px-3 py-2.5 text-[13px] leading-relaxed text-ink-800">
                  <span className="mb-1 flex items-center gap-1.5 text-[10.5px] font-bold tracking-wide text-brand-700"><AiMark className="h-3.5 w-3.5" />{tx("AI-GENERATED · ADVICE ONLY", "এআই-তৈরি · শুধু পরামর্শ")}</span>
                  {m.text}
                  <span className="mt-2 block border-t border-line pt-2 text-[11px] text-ink-500">{tx("Check before you use it. You are responsible for what you submit or publish.", "ব্যবহারের আগে যাচাই করুন। আপনি যা জমা বা প্রকাশ করবেন তার দায় আপনার।")}</span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-1">
                    {m.rated ? (
                      <span className="text-[11.5px] text-ink-500">{m.rated === "up" ? tx("Marked helpful", "সহায়ক বলা হয়েছে") : tx("Marked not helpful", "সহায়ক নয় বলা হয়েছে")}</span>
                    ) : (
                      <>
                        <button aria-label={tx("Helpful", "সহায়ক")} onClick={() => rate(m, true)} className="rounded-md p-1.5 text-ink-400 hover:bg-ink-100 hover:text-success-600"><ThumbsUp className="h-3.5 w-3.5" /></button>
                        <button aria-label={tx("Not helpful", "সহায়ক নয়")} onClick={() => rate(m, false)} className="rounded-md p-1.5 text-ink-400 hover:bg-ink-100 hover:text-danger-600"><ThumbsDown className="h-3.5 w-3.5" /></button>
                      </>
                    )}
                    {m.reported ? (
                      <span className="ml-auto text-[11.5px] font-medium text-ink-500">{tx("Reported", "রিপোর্ট করা হয়েছে")}</span>
                    ) : (
                      <button onClick={() => setReporting(reporting === m.id ? null : m.id)} className="ml-auto flex items-center gap-1 rounded-md px-1.5 py-1 text-[11.5px] font-medium text-ink-500 hover:bg-ink-100 hover:text-danger-600"><Flag className="h-3.5 w-3.5" />{tx("Report", "রিপোর্ট")}</button>
                    )}
                  </span>
                  {reporting === m.id && (
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {REASONS.map((r) => <button key={r} onClick={() => report(m, r)} className="rounded-full border border-line px-2.5 py-1 text-[11.5px] text-ink-700 hover:border-danger-600/40 hover:bg-danger-50">{r}</button>)}
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          ))}
          {busy && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mr-6 flex w-16 gap-1 rounded-2xl border border-line bg-surface px-3 py-3">{[0, 1, 2].map((i) => <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-ink-400" animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.12 }} />)}</motion.div>}
        </AnimatePresence>
        <div ref={end} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(q); }} className="border-t border-line p-3">
        <div className="flex gap-2">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Type your question…", "আপনার প্রশ্ন লিখুন…")} aria-label={tx("Question for the assistant", "সহকারীর জন্য প্রশ্ন")} />
          <Button type="submit" size="icon" aria-label={tx("Send", "পাঠান")} disabled={!q.trim() || busy}><Send className="h-4 w-4" /></Button>
        </div>
        <p className="mt-1.5 text-[11px] text-ink-400">{tx("Don't type phone, NID or bank numbers. Sample replies; no real AI is called.", "ফোন, এনআইডি বা ব্যাংক নম্বর লিখবেন না। নমুনা উত্তর; আসল এআই কল হয় না।")}</p>
      </form>
    </div>
  );
}
