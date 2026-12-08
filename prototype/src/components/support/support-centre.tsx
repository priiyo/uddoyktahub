"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, CreditCard, GraduationCap, LifeBuoy, MessageCircle, Package, Plus, Search, ThumbsUp, UserRound, Wrench, X, HelpCircle, Clock } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { FileDrop } from "@/components/shared/file-drop";
import { toast } from "@/components/ui/toast";
import { TicketThread } from "@/components/support/ticket-thread";
import { CATS, catOf } from "@/components/help/help-centre";
import { EntHero, Panel, EASE } from "@/components/ent/kit";
import { createTicket } from "@/services/support";
import { cn } from "@/lib/utils";
import type { Article, Ticket } from "@/data/types";

type TCat = Ticket["category"];
const TCATS: { id: TCat; en: string; bn: string; icon: typeof UserRound }[] = [
  { id: "order", en: "Order", bn: "অর্ডার", icon: Package },
  { id: "payment", en: "Payment", bn: "পেমেন্ট", icon: CreditCard },
  { id: "course", en: "Course", bn: "কোর্স", icon: GraduationCap },
  { id: "account", en: "Account", bn: "অ্যাকাউন্ট", icon: UserRound },
  { id: "technical", en: "Technical", bn: "প্রযুক্তিগত", icon: Wrench },
  { id: "other", en: "Other", bn: "অন্যান্য", icon: HelpCircle },
];

/** Where a ticket is: sent, with support, replied, solved. */
function stageOf(t: Ticket) {
  const replied = t.messages.some((m) => m.by !== t.userId && !m.internal);
  if (t.status === "resolved" || t.status === "closed") return 3;
  if (replied) return 2;
  return 1;
}

function TicketTrack({ t, dark }: { t: Ticket; dark?: boolean }) {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const s = stageOf(t);
  const steps = [tx("Sent", "পাঠানো"), tx("With support", "সাপোর্টে"), tx("Replied", "উত্তর এসেছে"), tx("Solved", "সমাধান")];
  return (
    <div className="relative">
      <div className={cn("absolute top-[11px] right-[12%] left-[12%] h-[2px]", dark ? "bg-white/12" : "bg-ink-100")} />
      <motion.div initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: s / 3 }} transition={{ duration: 1, ease: EASE, delay: 0.2 }} style={{ transformOrigin: "left" }} className={cn("absolute top-[11px] left-[12%] h-[2px] w-[76%]", dark ? "bg-lime-300" : "bg-brand-600")} />
      <ol className="relative grid grid-cols-4">
        {steps.map((l, i) => {
          const done = i < s || s === 3;
          const now = i === s && s < 3;
          return (
            <li key={l} className="flex flex-col items-center text-center">
              <motion.span initial={reduce ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15 + i * 0.12, duration: 0.4, ease: EASE }} className={cn("relative flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold", done ? (dark ? "bg-lime-300 text-night-900" : "bg-brand-600 text-white") : now ? (dark ? "bg-night-900 text-lime-300 ring-2 ring-lime-300" : "bg-white text-brand-700 ring-2 ring-brand-600") : dark ? "bg-night-800 text-white/40 ring-1 ring-white/15" : "bg-white text-ink-300 ring-1 ring-ink-200")}>
                {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                {now && !reduce && <span className={cn("absolute inset-0 animate-ping rounded-full opacity-30", dark ? "bg-lime-300" : "bg-brand-600")} />}
              </motion.span>
              <span className={cn("mt-1.5 text-[11px] leading-tight", dark ? (done || now ? "text-white/85" : "text-white/40") : done || now ? "text-ink-700" : "text-ink-400")}>{l}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Right side of the hero: latest ticket's progress, or reply-time info when there is none. */
function HeroArt({ t, onOpen }: { t?: Ticket; onOpen: (id: string) => void }) {
  const { tx, rel } = useI18n();
  const reduce = useReducedMotion();
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6, ease: EASE }} className="card-bob ml-auto max-w-[420px] rounded-2xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur-sm">
      {t ? (
        <button type="button" onClick={() => onOpen(t.id)} className="block w-full text-left">
          <p className="flex items-center justify-between gap-2 text-[11.5px] text-white/55"><span>{tx("Your latest ticket", "আপনার সর্বশেষ টিকিট")} · {t.code}</span><span>{rel(t.createdAt)}</span></p>
          <p className="mt-1 truncate text-[15px] font-semibold text-white">{t.subject}</p>
          <div className="mt-4"><TicketTrack t={t} dark /></div>
        </button>
      ) : (
        <div>
          <p className="text-[11.5px] text-white/55">{tx("How we reply", "আমরা কীভাবে উত্তর দিই")}</p>
          <ul className="mt-2 space-y-2 text-[13px] text-white/80">
            <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-lime-300" />{tx("Most tickets get a first reply within one working day (sample target).", "বেশিরভাগ টিকিটে এক কার্যদিবসে প্রথম উত্তর (নমুনা লক্ষ্য)।")}</li>
            <li className="flex items-center gap-2"><MessageCircle className="h-4 w-4 text-lime-300" />{tx("Replies arrive here and in your notifications.", "উত্তর এখানে ও নোটিফিকেশনে আসে।")}</li>
          </ul>
        </div>
      )}
    </motion.div>
  );
}

/** S-05 Help and support (FR-COM-004, FR-GOV-003): the public help centre's look inside the app, plus tickets. */
export function SupportCentre() {
  const { tx, L, rel, num, lang } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Article["category"] | "all">("all");
  const [openA, setOpenA] = useState<string | null>(null);
  const [voted, setVoted] = useState<string[]>([]);
  const [mode, setMode] = useState<"home" | "new" | string>("home");
  const [f, setF] = useState({ subject: "", category: "order" as TCat, priority: "normal" as Ticket["priority"], text: "", file: "" });
  const [busy, setBusy] = useState(false);
  const published = useMemo(() => st.articles.filter((a) => a.status === "published"), [st.articles]);
  const list = useMemo(() => published.filter((a) => (cat === "all" || a.category === cat) && (!q || `${a.title.en} ${a.title.bn} ${a.body.en} ${a.body.bn}`.toLowerCase().includes(q.toLowerCase()))).slice(0, 8), [published, cat, q]);
  if (!user) return null;
  const mine = st.tickets.filter((t) => t.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const active = mine.filter((t) => t.status === "open" || t.status === "pending");
  const first = ((lang === "bn" ? user.nameBn : user.name) || user.name).split(" ")[0];
  const open = mine.find((t) => t.id === mode);
  const go = (m: string) => { setMode(m); if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); };
  const vote = (a: Article) => { st.patch("articles", a.id, { helpful: a.helpful + 1 }); setVoted((v) => [...v, a.id]); toast.success(tx("Thanks for the feedback", "মতামতের জন্য ধন্যবাদ")); };

  /* ---------- one ticket ---------- */
  if (open) return (
    <div className="mx-auto max-w-3xl">
      <button onClick={() => go("home")} className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[13px] font-medium text-ink-700 hover:text-ink-900"><ArrowLeft className="h-4 w-4" />{tx("Back to support", "সহায়তায় ফিরুন")}</button>
      <EntHero eyebrow={<span className="flex items-center gap-2">{open.code} · {rel(open.createdAt)} <StatusBadge status={open.status} /></span>} title={open.subject} sub={<div className="mt-3 max-w-md"><TicketTrack t={open} dark /></div>} />
      <Panel icon="life" tone="#2563a8" title={tx("Conversation", "কথোপকথন")}><TicketThread t={open} /></Panel>
    </div>
  );

  /* ---------- new ticket ---------- */
  if (mode === "new") return (
    <div className="mx-auto max-w-5xl">
      <button onClick={() => go("home")} className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[13px] font-medium text-ink-700 hover:text-ink-900"><ArrowLeft className="h-4 w-4" />{tx("Back to support", "সহায়তায় ফিরুন")}</button>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Panel icon="life" tone="#2563a8" title={tx("Open a ticket", "টিকিট খুলুন")} sub={tx("Tell us what happened. We reply in this page.", "কী হয়েছে লিখুন। আমরা এই পাতাতেই উত্তর দেব।")}>
          <div className="space-y-5">
            <div>
              <p className="mb-2 text-[13px] font-medium text-ink-800">{tx("What is it about?", "কী বিষয়ে?")}</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {TCATS.map((c) => {
                  const on = f.category === c.id;
                  return (
                    <button key={c.id} type="button" aria-pressed={on} onClick={() => setF({ ...f, category: c.id })} className={cn("relative flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-[12.5px] font-medium transition", on ? "border-brand-600 bg-brand-50 text-brand-800" : "border-black/[0.08] bg-white text-ink-600 hover:border-ink-300")}>
                      <c.icon className={cn("h-5 w-5", on ? "text-brand-700" : "text-ink-400")} />{L(c)}
                      {on && <motion.span layoutId="tcat" className="absolute inset-x-3 -bottom-px h-[3px] rounded-full bg-brand-600" />}
                    </button>
                  );
                })}
              </div>
            </div>
            <Field label={tx("Subject", "বিষয়")} required><Input value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} maxLength={120} placeholder={tx("e.g. Payment shows pending", "যেমন: পেমেন্ট পেন্ডিং দেখাচ্ছে")} /></Field>
            <Field label={tx("How urgent?", "কতটা জরুরি?")}><Select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as Ticket["priority"] })}><option value="low">{tx("Low: a question", "কম: একটি প্রশ্ন")}</option><option value="normal">{tx("Normal", "সাধারণ")}</option><option value="high">{tx("High: money or an order is affected", "বেশি: টাকা বা অর্ডার প্রভাবিত")}</option><option value="urgent">{tx("Urgent: account security", "জরুরি: অ্যাকাউন্টের নিরাপত্তা")}</option></Select></Field>
            <Field label={tx("What happened?", "কী হয়েছে?")} required hint={tx("Include order or payment codes if you have them. Never share passwords or OTPs.", "অর্ডার বা পেমেন্ট কোড থাকলে দিন। কখনো পাসওয়ার্ড বা ওটিপি দেবেন না।")}><Textarea rows={5} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></Field>
            <FileDrop compact onDone={(x) => setF({ ...f, file: x.name })} label={f.file || tx("Attach a screenshot (optional)", "স্ক্রিনশট যুক্ত করুন (ঐচ্ছিক)")} />
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => go("home")}>{tx("Cancel", "বাতিল")}</Button><Button loading={busy} disabled={f.subject.trim().length < 5 || f.text.trim().length < 10} onClick={async () => { setBusy(true); const t = await createTicket(f); setBusy(false); toast.success(tx(`Ticket ${t.code} created`, `টিকিট ${t.code} তৈরি হয়েছে`)); go(t.id); }}>{tx("Submit ticket", "টিকিট জমা দিন")}</Button></div>
          </div>
        </Panel>
        <Panel icon="book" tone="#0f5c4d" title={tx("Get a faster answer", "দ্রুত উত্তর পেতে")} delay={0.1} className="h-fit bg-[#eaf2ee]">
          <ol className="space-y-3 text-[13px] text-ink-700">
            {[tx("Add the order, payment or course code.", "অর্ডার, পেমেন্ট বা কোর্স কোড দিন।"), tx("Say what you expected and what you saw.", "কী আশা করেছিলেন আর কী দেখলেন লিখুন।"), tx("A screenshot helps a lot.", "একটি স্ক্রিনশট অনেক সাহায্য করে।")].map((s, i) => (
              <li key={i} className="flex gap-2.5"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-night-900 text-[11px] font-semibold text-lime-300">{num(i + 1)}</span>{s}</li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  );

  /* ---------- home ---------- */
  const quick = [tx("refund", "রিফান্ড"), tx("certificate", "সনদ"), "bKash", tx("quote", "কোটেশন")];
  return (
    <div className="mx-auto max-w-[1180px]">
      <EntHero
        eyebrow={tx("Help and support", "সহায়তা")}
        title={<>{tx(`How can we help, ${first}?`, `কীভাবে সাহায্য করতে পারি, ${first}?`)}</>}
        sub={
          <div>
            <label className="group mt-2 flex h-12 max-w-lg items-center gap-3 rounded-2xl bg-white px-4 text-ink-900 ring-2 ring-transparent transition focus-within:ring-lime-300">
              <Search className="h-5 w-5 shrink-0 text-ink-400" />
              <input aria-label={tx("Search help", "সহায়তা খুঁজুন")} value={q} onChange={(e) => { setQ(e.target.value); setOpenA(null); }} placeholder={tx("Search: refund, certificate, RFQ…", "খুঁজুন: রিফান্ড, সনদ, আরএফকিউ…")} className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-400" />
              {q && <button type="button" onClick={() => setQ("")} aria-label={tx("Clear search", "খোঁজা মুছুন")} className="rounded-full p-1 text-ink-400 hover:bg-ink-50"><X className="h-4 w-4" /></button>}
            </label>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
              {quick.map((k) => <button key={k} type="button" onClick={() => setQ(k)} className="rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-white/80 transition hover:border-lime-300/60 hover:text-lime-200">{k}</button>)}
            </div>
          </div>
        }
        art={<HeroArt t={active[0] ?? mine[0]} onOpen={go} />}
      />

      {/* categories */}
      <div className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-2 [scrollbar-width:none]">
        {CATS.map((c, i) => {
          const on = cat === c.id;
          return (
            <motion.button key={c.id} type="button" aria-pressed={on} onClick={() => { setCat(on ? "all" : c.id); setOpenA(null); }} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.04, duration: 0.45, ease: EASE }} className={cn("relative flex shrink-0 items-center gap-2.5 overflow-hidden rounded-2xl border bg-white py-2.5 pr-4 pl-2.5 text-left transition-shadow", on ? "shadow-[0_14px_30px_-18px_rgba(16,48,42,0.55)]" : "hover:shadow-[0_10px_24px_-18px_rgba(16,48,42,0.5)]")} style={{ borderColor: on ? `${c.c}66` : "rgba(0,0,0,0.06)" }}>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg text-white" style={{ background: c.c }}><c.icon className="h-4 w-4" /></span>
              <span className="text-[13.5px] font-semibold whitespace-nowrap text-ink-900">{L(c)}</span>
              {on && <motion.span layoutId="sup-cat" className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: c.c }} />}
            </motion.button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* answers */}
        <div className="min-w-0">
          <h2 className="mb-3 text-[17px] font-semibold text-ink-900">{q ? tx("Results", "ফলাফল") : cat === "all" ? tx("Common questions", "সাধারণ প্রশ্ন") : L(catOf(cat))}</h2>
          <ul className="space-y-2.5">
            <AnimatePresence initial={false} mode="popLayout">
              {list.map((a, i) => {
                const c = catOf(a.category);
                const isOpen = openA === a.id;
                return (
                  <motion.li key={a.id} layout={!reduce} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: i * 0.03, duration: 0.4, ease: EASE }} className={cn("overflow-hidden rounded-2xl border bg-white transition-shadow", isOpen ? "border-black/[0.1] shadow-[0_18px_40px_-26px_rgba(16,48,42,0.5)]" : "border-black/[0.06]")}>
                    <button type="button" onClick={() => setOpenA(isOpen ? null : a.id)} aria-expanded={isOpen} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors" style={{ background: isOpen ? c.c : `${c.c}14`, color: isOpen ? "#fff" : c.c }}><c.icon className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14.5px] font-semibold text-ink-900">{L(a.title)}</span>
                        <span className="mt-0.5 flex items-center gap-2 text-[12px] text-ink-400">{L(c)}{a.audience === "members" && <span className="rounded-full bg-ink-50 px-1.5 py-px text-[10.5px] font-medium text-ink-500">{tx("Members", "সদস্য")}</span>}</span>
                      </span>
                      <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.3, ease: EASE }} className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", isOpen ? "bg-night-900 text-lime-300" : "bg-ink-50 text-ink-500")}><ChevronDown className="h-4 w-4" /></motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div key="b" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
                          <div className="border-t border-black/[0.05] px-4 pt-3.5 pb-4 sm:pl-[64px]">
                            <p className="text-[14px] leading-relaxed text-ink-700">{L(a.body)}</p>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <button type="button" disabled={voted.includes(a.id)} onClick={() => vote(a)} className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] px-2.5 py-1 text-[12.5px] text-ink-600 transition hover:border-brand-600 hover:text-brand-700 disabled:opacity-50"><ThumbsUp className="h-3.5 w-3.5" />{voted.includes(a.id) ? tx("Thanks!", "ধন্যবাদ!") : tx("This helped", "সহায়ক ছিল")}</button>
                              <button type="button" onClick={() => go("new")} className="text-[12.5px] font-medium text-brand-700 hover:underline">{tx("Still stuck? Open a ticket", "এখনো সমস্যা? টিকিট খুলুন")}</button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          {!list.length && (
            <div className="rounded-2xl border border-dashed border-ink-200 bg-white/60 py-10 text-center">
              <Search className="mx-auto h-6 w-6 text-ink-300" />
              <p className="mt-2 text-[13.5px] text-ink-600">{tx("No article matches. Open a ticket and we will help.", "কোনো লেখা মেলেনি। টিকিট খুলুন, আমরা সাহায্য করব।")}</p>
              <Button className="mt-3" size="sm" onClick={() => go("new")}><Plus className="h-4 w-4" />{tx("New ticket", "নতুন টিকিট")}</Button>
            </div>
          )}
        </div>

        {/* tickets */}
        <div className="min-w-0 space-y-4">
          <Panel icon="life" tone="#2563a8" title={tx("My tickets", "আমার টিকিট")} sub={active.length ? tx(`${active.length} open`, `${num(active.length)}টি খোলা`) : undefined} action={<Button size="sm" onClick={() => go("new")}><Plus className="h-4 w-4" />{tx("New ticket", "নতুন টিকিট")}</Button>} className="p-0 [&>div:first-child]:px-5 [&>div:first-child]:pt-5">
            {mine.length === 0 ? (
              <div className="px-5 pb-5 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf2ee] text-brand-700"><LifeBuoy className="h-6 w-6" /></span>
                <p className="mt-2 text-[13px] text-ink-500">{tx("No tickets yet. Search first; if it doesn't help, open one.", "এখনো টিকিট নেই। আগে খুঁজুন; কাজ না হলে টিকিট খুলুন।")}</p>
              </div>
            ) : (
              <ul className="divide-y divide-black/[0.05] border-t border-black/[0.05]">
                {mine.map((t, i) => (
                  <motion.li key={t.id} initial={reduce ? false : { opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05, duration: 0.4, ease: EASE }}>
                    <button onClick={() => go(t.id)} className="group w-full px-5 py-3 text-left transition hover:bg-[#f3f7f4]">
                      <div className="flex items-center justify-between gap-2"><b className="truncate text-[13.5px] font-semibold text-ink-900">{t.subject}</b><StatusBadge status={t.status} /></div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="flex flex-1 gap-1" aria-hidden>{[0, 1, 2, 3].map((k) => <span key={k} className={cn("h-1 flex-1 rounded-full", k <= stageOf(t) ? "bg-brand-600" : "bg-ink-100")} />)}</span>
                        <span className="shrink-0 text-[11.5px] text-ink-400">{t.code} · {rel(t.createdAt)}</span>
                      </div>
                    </button>
                  </motion.li>
                ))}
              </ul>
            )}
          </Panel>
          <motion.div initial={reduce ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, ease: EASE }} className="relative overflow-hidden rounded-[20px] bg-night-900 p-5 text-white">
            <span className="cta-ring pointer-events-none absolute -top-12 -right-10 h-36 w-36 rounded-full border-[14px] border-lime-300/10" aria-hidden />
            <p className="relative text-[15.5px] font-semibold">{tx("Can't find it?", "খুঁজে পাচ্ছেন না?")}</p>
            <p className="relative mt-1 text-[13px] text-white/70">{tx("Open a ticket. A person from support replies here.", "টিকিট খুলুন। সাপোর্টের একজন এখানে উত্তর দেবেন।")}</p>
            <Button variant="lime" size="sm" className="relative mt-3" onClick={() => go("new")}>{tx("Open a ticket", "টিকিট খুলুন")}<ArrowRight className="h-4 w-4" /></Button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
