"use client";
import { AiMark } from "@/components/shared/ai-mark";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bot, Send, ThumbsDown, ThumbsUp } from "lucide-react";
import { useApp } from "@/store";
import { aiQuotaReached } from "@/services/studio";
import { quotaToast } from "@/components/shared/ai-mark";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { DemoBadge } from "@/components/ui/demo";
import { latency } from "@/services/core";
import { uid } from "@/lib/utils";

const CANNED = [
  { en: "Short answer: start from a real customer's problem, then test a small paid offer before investing more. Try writing down three people you could ask this week.", bn: "সংক্ষেপে: সত্যিকারের গ্রাহকের সমস্যা থেকে শুরু করুন, তারপর বেশি বিনিয়োগের আগে ছোট একটি পেইড অফার পরীক্ষা করুন। এই সপ্তাহে জিজ্ঞেস করতে পারেন এমন তিনজনের নাম লিখুন।" },
  { en: "Think of it as cost + effort + a margin you can defend. Compare with two local competitors, then round to a price your buyers recognise.", bn: "এটাকে খরচ + পরিশ্রম + যুক্তিসংগত মুনাফা হিসেবে ভাবুন। দুইজন স্থানীয় প্রতিযোগীর সঙ্গে তুলনা করে ক্রেতার কাছে পরিচিত একটি দামে নিন।" },
  { en: "A good example from this lesson: a tailoring service in Mymensingh offering a fixed 3-day blouse package with one free fitting.", bn: "এই পাঠের একটি ভালো উদাহরণ: ময়মনসিংহের একটি দর্জি সেবা যেখানে একটি ফিটিংসহ ৩ দিনের নির্দিষ্ট ব্লাউজ প্যাকেজ।" },
];

/** SIM-14 AI learning assistant. Advisory only (FR-AI-001/004): canned responses, labelled, logged, never authoritative. */
export function AiTutor({ context }: { context: string }) {
  const { tx, L } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<{ id: string; who: "me" | "ai"; text: string; logId?: string; rated?: boolean }[]>([]);
  async function ask(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim() || !user) return;
    if (aiQuotaReached(user.id)) return quotaToast();
    const text = q.trim();
    setQ("");
    setMsgs((m) => [...m, { id: uid("m"), who: "me", text }]);
    setBusy(true);
    await latency(900);
    const out = L(CANNED[(text.length + msgs.length) % CANNED.length]);
    const logId = uid("ai");
    st.add("aiLogs", { id: logId, userId: user.id, feature: "learning-assistant", prompt: `${context}: ${text}`, output: out, at: new Date().toISOString(), accepted: false });
    setMsgs((m) => [...m, { id: uid("m"), who: "ai", text: out, logId }]);
    setBusy(false);
  }
  function rate(id: string, logId: string, good: boolean) {
    st.patch("aiLogs", logId, { accepted: good });
    setMsgs((m) => m.map((x) => (x.id === id ? { ...x, rated: true } : x)));
  }
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#6b4ab0]/10 text-[#6b4ab0]"><AiMark className="h-4 w-4" /></span>
        <p className="text-[13.5px] font-semibold text-ink-900">{tx("Learning assistant", "শেখার সহকারী")}</p>
        <DemoBadge className="ml-auto" label="AI · DEMO" />
      </div>
      <p className="border-b border-line bg-ink-50/60 px-4 py-2 text-[11.5px] text-ink-500">{tx("Simulated AI with fixed sample replies. Advice only; check with your trainer. Prompts are logged for AI governance review.", "নির্দিষ্ট নমুনা উত্তরসহ সিমুলেটেড AI। শুধু পরামর্শ; প্রশিক্ষকের সঙ্গে যাচাই করুন। AI তদারকির জন্য প্রশ্ন লগ হয়।")}</p>
      <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {msgs.length === 0 && <p className="text-[12.5px] text-ink-400">{tx("Ask about this lesson, e.g. “How do I price my first package?”", "এই পাঠ নিয়ে প্রশ্ন করুন, যেমন “প্রথম প্যাকেজের দাম কীভাবে ঠিক করব?”")}</p>}
        <AnimatePresence initial={false}>
          {msgs.map((m) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={m.who === "me" ? "ml-8 rounded-lg rounded-br-sm bg-brand-600 px-3 py-2 text-[13px] text-white" : "mr-6 rounded-lg rounded-bl-sm border border-line bg-surface px-3 py-2 text-[13px] text-ink-800"}>
              {m.who === "ai" && <span className="mb-1 flex items-center gap-1 text-[10.5px] font-bold text-[#6b4ab0]"><Bot className="h-3 w-3" />AI · DEMO</span>}
              {m.text}
              {m.who === "ai" && m.logId && !m.rated && (
                <span className="mt-2 flex gap-1">
                  <button aria-label={tx("Helpful", "সহায়ক")} onClick={() => rate(m.id, m.logId!, true)} className="rounded p-1 text-ink-400 hover:bg-ink-100 hover:text-success-600"><ThumbsUp className="h-3.5 w-3.5" /></button>
                  <button aria-label={tx("Not helpful", "সহায়ক নয়")} onClick={() => rate(m.id, m.logId!, false)} className="rounded p-1 text-ink-400 hover:bg-ink-100 hover:text-danger-600"><ThumbsDown className="h-3.5 w-3.5" /></button>
                </span>
              )}
            </motion.div>
          ))}
          {busy && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mr-6 flex w-16 gap-1 rounded-lg border border-line bg-surface px-3 py-3">{[0, 1, 2].map((i) => <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-ink-400" animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.12 }} />)}</motion.div>}
        </AnimatePresence>
      </div>
      <form onSubmit={ask} className="flex gap-2 border-t border-line p-3">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Ask a question…", "প্রশ্ন লিখুন…")} aria-label={tx("Question for the assistant", "সহকারীর জন্য প্রশ্ন")} />
        <Button type="submit" size="icon" aria-label={tx("Send", "পাঠান")} disabled={!q.trim() || busy}><Send className="h-4 w-4" /></Button>
      </form>
    </div>
  );
}
