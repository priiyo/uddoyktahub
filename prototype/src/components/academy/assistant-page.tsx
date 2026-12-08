"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, BookOpenText, Calculator, Flag, ListChecks, MessageSquare, PanelLeft, Plus, Search, ThumbsDown, ThumbsUp } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { useAiChats, type ChatMsg } from "@/hooks/use-ai-chats";
import { aiQuotaReached } from "@/services/studio";
import { AI_EXAMPLES, aiUsedToday, askAssistant, redact, reportAi } from "@/services/assistant";
import { AiMark, quotaToast } from "@/components/shared/ai-mark";
import { Avatar } from "@/components/ui/avatar";
import { Sheet } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { cn, uid } from "@/lib/utils";

/** Glossy green orb (original art): layered radial gradients, slow drift. */
export function Orb({ size = 84 }: { size?: number }) {
  const reduce = useReducedMotion();
  return (
    <div className="relative" style={{ width: size, height: size }} aria-hidden>
      <div className="absolute inset-[-30%] rounded-full bg-[radial-gradient(circle,rgba(63,209,161,0.35),transparent_65%)] blur-xl" />
      <motion.div
        className="absolute inset-0 rounded-full shadow-[0_18px_40px_-12px_rgba(15,92,77,0.55)]"
        style={{ background: "radial-gradient(circle at 30% 28%, #ffffff 0 9%, rgba(255,255,255,0) 26%), radial-gradient(circle at 70% 75%, #c8f169 0 18%, rgba(200,241,105,0) 48%), radial-gradient(circle at 25% 80%, #3fd1a1 0 20%, rgba(63,209,161,0) 55%), conic-gradient(from 210deg, #0f5c4d, #1d7a65, #3fd1a1, #c8f169, #3fd1a1, #0f5c4d)" }}
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
      />
      <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_32%_25%,rgba(255,255,255,0.75),rgba(255,255,255,0)_38%)]" />
    </div>
  );
}

/** Big rounded input with a green gradient border. */
export function Composer({ value, onChange, onSend, busy, big }: { value: string; onChange: (v: string) => void; onSend: () => void; busy: boolean; big?: boolean }) {
  const { tx } = useI18n();
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSend(); }} className="rounded-[24px] p-[2px] shadow-[0_18px_40px_-22px_rgba(15,92,77,0.6)]" style={{ background: "linear-gradient(100deg, #0f5c4d 0%, #3fd1a1 35%, #c8f169 65%, #1d7a65 100%)" }}>
      <div className="rounded-[22.5px] bg-white px-4 pt-3 pb-2.5">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onSend(); } }}
          rows={big ? 2 : 1}
          placeholder={tx("Ask anything about your learning…", "শেখা নিয়ে যেকোনো প্রশ্ন করুন…")}
          aria-label={tx("Question for the assistant", "সহকারীর জন্য প্রশ্ন")}
          className="block w-full resize-none bg-transparent text-[16px] leading-relaxed text-ink-900 outline-none placeholder:text-ink-400 sm:text-[15px]"
        />
        <div className="mt-1.5 flex items-center justify-end">
          <button type="submit" disabled={!value.trim() || busy} aria-label={tx("Send", "পাঠান")} className="flex h-10 w-10 items-center justify-center rounded-full bg-night-900 text-white transition-opacity hover:bg-night-800 disabled:opacity-35">
            <ArrowUp className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </form>
  );
}

/** Chat list panel: new chat, search, history, the learner at the foot. */
function ChatList({ active, onPick, onNew }: { active: string | null; onPick: (id: string) => void; onNew: () => void }) {
  const { tx, num } = useI18n();
  const { user } = useSession();
  const quota = useApp((s) => s.config.aiQuotaPerDay);
  useApp((s) => s.aiLogs.length);
  const all = useAiChats((s) => s.chats);
  const [q, setQ] = useState("");
  const mine = all.filter((c) => c.userId === user?.id && c.title.toLowerCase().includes(q.trim().toLowerCase()));
  const used = user ? aiUsedToday(user.id) : 0;
  return (
    <div className="flex h-full min-h-0 flex-col p-3">
      <button type="button" onClick={onNew} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-50 text-[14px] font-semibold text-brand-700 transition-colors hover:bg-brand-100">
        <Plus className="h-4 w-4" />{tx("New chat", "নতুন চ্যাট")}
      </button>
      <label className="mt-2 flex h-10 items-center gap-2 rounded-xl bg-ink-50 px-3 text-ink-400 focus-within:ring-2 focus-within:ring-brand-200">
        <Search className="h-4 w-4 shrink-0" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Search chats…", "চ্যাট খুঁজুন…")} className="w-full min-w-0 bg-transparent text-[16px] text-ink-900 outline-none placeholder:text-ink-400 sm:text-[13.5px]" />
      </label>
      <p className="mt-4 mb-1.5 px-1 text-[11.5px] font-medium text-ink-400">{tx("All chats", "সব চ্যাট")}</p>
      <ul className="scrollbar-thin min-h-0 flex-1 space-y-0.5 overflow-y-auto">
        {mine.length === 0 && <li className="px-2 py-2 text-[12.5px] text-ink-400">{q ? tx("No chat found", "কোনো চ্যাট পাওয়া যায়নি") : tx("Your chats will show here", "আপনার চ্যাট এখানে দেখাবে")}</li>}
        {mine.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => onPick(c.id)} aria-current={c.id === active ? "true" : undefined} className={cn("flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-[13px] transition-colors", c.id === active ? "border border-line bg-white font-medium text-ink-900 shadow-sm" : "text-ink-600 hover:bg-ink-50")}>
              <MessageSquare className={cn("h-4 w-4 shrink-0", c.id === active ? "text-brand-700" : "text-ink-400")} />
              <span className="min-w-0 flex-1 truncate">{c.title}</span>
            </button>
          </li>
        ))}
      </ul>
      {user && (
        <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-line bg-white p-2.5">
          <Avatar name={user.name} src={user.photo} size={34} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold text-ink-900">{user.name}</p>
            <p className="text-[11.5px] text-ink-500">{tx(`${used} of ${quota} questions today`, `আজ ${num(quota)}টির মধ্যে ${num(used)}টি প্রশ্ন`)}</p>
          </div>
        </div>
      )}
    </div>
  );
}

/** One assistant answer: notice next to it (FR-AI-002), rate, report (FR-AI-008). */
export function Answer({ m, chatId }: { m: ChatMsg; chatId: string }) {
  const { tx } = useI18n();
  const patch = useAiChats((s) => s.patchMsg);
  const [open, setOpen] = useState(false);
  const REASONS = [tx("Wrong or misleading", "ভুল বা বিভ্রান্তিকর"), tx("Unsafe or offensive", "অনিরাপদ বা আপত্তিকর"), tx("Not about my question", "প্রশ্নের সঙ্গে মিল নেই")];
  function rate(good: boolean) { useApp.getState().patch("aiLogs", m.logId!, { accepted: good }); patch(chatId, m.id, { rated: good ? "up" : "down" }); }
  function report(r: string) { reportAi(m.logId!, r); patch(chatId, m.id, { reported: true }); setOpen(false); toast.success(tx("Report sent", "রিপোর্ট পাঠানো হয়েছে"), tx("The AI review team will check this answer.", "এআই পর্যালোচনা দল উত্তরটি দেখবে।")); }
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-night-900"><AiMark dark className="h-[18px] w-[18px]" /></span>
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl rounded-tl-sm border border-white/80 bg-white/85 px-4 py-3 text-[14px] leading-relaxed text-ink-800 shadow-[0_8px_24px_-18px_rgba(16,48,42,0.4)] backdrop-blur">
          {m.text}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-[11.5px] text-ink-500">
          <span>{tx("AI-generated advice. Check it; you are responsible for what you submit.", "এআই-তৈরি পরামর্শ। যাচাই করুন; যা জমা দেবেন তার দায় আপনার।")}</span>
          <span className="ml-auto flex items-center gap-0.5">
            {m.rated ? <span className="px-1">{m.rated === "up" ? tx("Helpful", "সহায়ক") : tx("Not helpful", "সহায়ক নয়")}</span> : (
              <>
                <button aria-label={tx("Helpful", "সহায়ক")} onClick={() => rate(true)} className="rounded-md p-1.5 hover:bg-white hover:text-success-600"><ThumbsUp className="h-3.5 w-3.5" /></button>
                <button aria-label={tx("Not helpful", "সহায়ক নয়")} onClick={() => rate(false)} className="rounded-md p-1.5 hover:bg-white hover:text-danger-600"><ThumbsDown className="h-3.5 w-3.5" /></button>
              </>
            )}
            {m.reported ? <span className="px-1 font-medium">{tx("Reported", "রিপোর্ট করা হয়েছে")}</span> : <button onClick={() => setOpen(!open)} className="flex items-center gap-1 rounded-md px-1.5 py-1 font-medium hover:bg-white hover:text-danger-600"><Flag className="h-3.5 w-3.5" />{tx("Report", "রিপোর্ট")}</button>}
          </span>
        </div>
        {open && <div className="mt-1.5 flex flex-wrap gap-1.5 px-1">{REASONS.map((r) => <button key={r} onClick={() => report(r)} className="rounded-full border border-line bg-white px-2.5 py-1 text-[12px] text-ink-700 hover:border-danger-600/40 hover:bg-danger-50">{r}</button>)}</div>}
      </div>
    </div>
  );
}

/** Shared chat logic: the home card and /app/assistant continue the same conversation. */
export function useAiChat(context: string) {
  const { lang } = useI18n();
  const { user } = useSession();
  const chats = useAiChats((s) => s.chats);
  const active = useAiChats((s) => s.current);
  const { add, push, setCurrent } = useAiChats.getState();
  const [busy, setBusy] = useState(false);
  const chat = useMemo(() => chats.find((c) => c.id === active && c.userId === user?.id) ?? null, [chats, active, user?.id]);
  async function send(raw: string) {
    const text = raw.trim();
    if (!text || !user || busy) return false;
    if (aiQuotaReached(user.id)) { quotaToast(); return false; }
    const r = redact(text);
    let id = chat?.id ?? null;
    if (!id) {
      id = uid("chat");
      add({ id, userId: user.id, title: r.text.length > 42 ? r.text.slice(0, 40) + "…" : r.text, at: new Date().toISOString(), msgs: [] });
      setCurrent(id);
    }
    push(id, { id: uid("m"), who: "me", text: r.text, hid: r.changed });
    setBusy(true);
    const res = await askAssistant(user.id, context, text, lang);
    push(id, { id: uid("m"), who: "ai", text: res.out, logId: res.id });
    setBusy(false);
    return true;
  }
  return { chat, busy, send, setActive: setCurrent };
}

/** Typing dots while the assistant answers. */
export function Typing() {
  const reduce = useReducedMotion();
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-night-900"><AiMark dark className="h-[18px] w-[18px]" /></span>
      <span className="flex gap-1 rounded-2xl bg-white/85 px-4 py-3.5">{[0, 1, 2].map((i) => <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-brand-600" animate={reduce ? undefined : { y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.12 }} />)}</span>
    </div>
  );
}

/** A learner's own question bubble. */
export function Mine({ m }: { m: ChatMsg }) {
  const { tx } = useI18n();
  return (
    <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-night-900 px-4 py-2.5 text-[14px] text-white">
      {m.text}
      {m.hid && <span className="mt-1 block text-[11px] text-white/70">{tx("Long numbers were hidden before asking.", "জিজ্ঞেস করার আগে লম্বা নম্বর লুকানো হয়েছে।")}</span>}
    </div>
  );
}

export const CARDS = [
  { key: "explain", icon: BookOpenText, t: { en: "Explain a lesson", bn: "পাঠ বুঝিয়ে দিন" }, d: { en: "Simple words, Bangla or English", bn: "সহজ ভাষায়, বাংলা বা ইংরেজিতে" } },
  { key: "price", icon: Calculator, t: { en: "Price my offer", bn: "অফারের দাম ঠিক করুন" }, d: { en: "Cost, time and a fair margin", bn: "খরচ, সময় আর ন্যায্য মুনাফা" } },
  { key: "task", icon: ListChecks, t: { en: "Plan my assignment", bn: "অ্যাসাইনমেন্টের পরিকল্পনা" }, d: { en: "Break the task into small steps", bn: "কাজটা ছোট ধাপে ভাগ করুন" } },
];

/** Learning assistant page (/app/assistant), FR-AI-001..008, SIM-14. Clean chat layout: history on the left, one input in the middle. */
export function AssistantPage() {
  const { tx, L, lang } = useI18n();
  const { user } = useSession();
  const reduce = useReducedMotion();
  const { chat, busy, send: ask, setActive } = useAiChat("assistant-page");
  const active = chat?.id ?? null;
  const [q, setQ] = useState("");
  const [drawer, setDrawer] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const first = ((lang === "bn" ? user?.nameBn : user?.name) || user?.name || "").split(" ")[0];
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [chat?.msgs.length, busy]);
  const send = (t: string) => { setQ(""); return ask(t); };
  const newChat = () => { setActive(null); setQ(""); setDrawer(false); };
  const list = <ChatList active={active} onPick={(id) => { setActive(id); setDrawer(false); }} onNew={newChat} />;

  return (
    <div className="-mx-1 grid h-[calc(100dvh-var(--dock-space)-120px)] min-h-[520px] overflow-hidden rounded-[26px] border border-black/[0.06] bg-white shadow-[0_1px_2px_rgba(16,48,42,0.04),0_20px_44px_-24px_rgba(16,48,42,0.25)] sm:mx-0 lg:h-[calc(100dvh-150px)] lg:min-h-[600px] lg:grid-cols-[264px_1fr]">
      <aside className="hidden min-h-0 border-r border-line bg-[#fbfdfc] lg:block">{list}</aside>

      <section className="relative flex min-h-0 min-w-0 flex-col overflow-hidden" style={{ background: "radial-gradient(60% 50% at 15% 8%, #dff5e9 0%, rgba(223,245,233,0) 100%), radial-gradient(45% 45% at 90% 25%, #eefad0 0%, rgba(238,250,208,0) 100%), radial-gradient(70% 55% at 55% 105%, #c9f0df 0%, rgba(201,240,223,0) 100%), radial-gradient(40% 40% at 10% 90%, #e6f7d4 0%, rgba(230,247,212,0) 100%), #f6fbf8" }}>
        {/* phone bar: chats drawer + new chat */}
        <div className="flex items-center justify-between px-3 pt-3 lg:hidden">
          <button type="button" onClick={() => setDrawer(true)} className="flex h-10 items-center gap-2 rounded-full border border-line bg-white/80 px-3.5 text-[13px] font-medium text-ink-700"><PanelLeft className="h-4 w-4" />{tx("Chats", "চ্যাট")}</button>
          <button type="button" onClick={newChat} aria-label={tx("New chat", "নতুন চ্যাট")} className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white/80 text-ink-700"><Plus className="h-4 w-4" /></button>
        </div>

        {!chat ? (
          <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-8 sm:py-6">
            <div className="flex min-h-full flex-col items-center justify-center">
            <motion.div initial={reduce ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }} className="origin-center scale-[0.78] sm:scale-100"><Orb /></motion.div>
            <p className="mt-4 text-[15px] text-ink-500 sm:mt-5">{tx(`Hey ${first}`, `হ্যালো ${first}`)}</p>
            <h1 className="mt-1 text-center text-[24px] leading-tight font-semibold tracking-[-0.02em] text-ink-900 sm:text-[30px]">{tx("What do you want to learn today?", "আজ কী শিখতে চান?")}</h1>
            <div className="mt-5 w-full max-w-[620px] sm:mt-7"><Composer big value={q} onChange={setQ} onSend={() => send(q)} busy={busy} /></div>
            <div className="mt-4 grid w-full max-w-[700px] grid-cols-1 gap-2 sm:mt-5 sm:grid-cols-3 sm:gap-3">
              {CARDS.map((c, i) => {
                const I = c.icon;
                const ex = AI_EXAMPLES.find((x) => x.key === c.key)!;
                return (
                  <motion.button key={c.key} type="button" onClick={() => send(L(ex))} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.07, duration: 0.45 }}
                    className="flex min-w-0 items-center gap-3 rounded-2xl border border-white bg-white/70 px-4 py-3 text-left sm:block sm:p-4 shadow-[0_8px_24px_-20px_rgba(16,48,42,0.5)] backdrop-blur transition-colors hover:border-brand-200 hover:bg-white">
                    <I className="h-[18px] w-[18px] shrink-0 text-brand-700" />
                    <span className="min-w-0">
                    <span className="block text-[14px] font-semibold text-ink-900 sm:mt-2.5">{L(c.t)}</span>
                    <span className="mt-0.5 hidden text-[12.5px] text-ink-500 sm:block">{L(c.d)}</span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
            <p className="mt-5 text-center text-[11.5px] text-ink-400">{tx("Advice only. It never submits, publishes or pays for you. Sample replies (DEMO).", "শুধু পরামর্শ। এটি কখনো আপনার হয়ে জমা, প্রকাশ বা পেমেন্ট করে না। নমুনা উত্তর (ডেমো)।")}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-8" aria-live="polite">
              <div className="mx-auto max-w-[720px] space-y-5">
                <AnimatePresence initial={false}>
                  {chat.msgs.map((m) => (
                    <motion.div key={m.id} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                      {m.who === "me" ? <Mine m={m} /> : <Answer m={m} chatId={chat.id} />}
                    </motion.div>
                  ))}
                </AnimatePresence>
                {busy && <Typing />}
                <div ref={end} />
              </div>
            </div>
            <div className="px-3 pt-1 pb-3 sm:px-8 sm:pb-5">
              <div className="mx-auto max-w-[720px]"><Composer value={q} onChange={setQ} onSend={() => send(q)} busy={busy} /></div>
            </div>
          </>
        )}
      </section>

      <Sheet open={drawer} onOpenChange={setDrawer} title={tx("Chats", "চ্যাট")} widthClass="w-[300px]">
        <div className="h-[calc(100dvh-56px)]">{list}</div>
      </Sheet>
    </div>
  );
}
