"use client";
import { createContext, useContext } from "react";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import { BadgeCheck, Box, Briefcase, Building2, Check, Clock, FileText, GraduationCap, Handshake, Laptop, Lightbulb, MapPin, Package, Rocket, ShieldCheck, ShoppingBag, Sprout, Store, TrendingUp, Users, Wrench } from "lucide-react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { categories } from "@/data/seed/commerce";
import { DISTRICTS, DISTRICTS_BN } from "@/data/seed/people";
import type { EntProfile } from "@/data/types";

export type Intent = "learn" | "sell" | "buy" | "institution";

/** Intent details captured at sign-up. Each field cites its SRS basis. */
export type IntentDetails = {
  // learn: FR-ENT-001 (stage, interests), FR-ENT-002 (pathways)
  stage: EntProfile["stage"];
  pathways: EntProfile["pathways"];
  interests: string[];
  // sell: FR-ORG-002 (seller business), FR-MKT-002/003 (service or product, category, geographic coverage)
  sellAs: "individual" | "business";
  shop: string;
  offer: "service" | "product";
  category: string;
  coverage: string;
  // buy: FR-ORG-001/002 (organisation name, corporate buyer or SME), FR-ORD-001 (RFQ scope)
  company: string;
  buyerType: "corporate" | "sme";
  needs: string[];
  // institution: FR-ORG-001/002 (name, type), FR-LMS-003/004 (delivery mode, seats)
  orgName: string;
  orgKind: "institution" | "training" | "sponsor";
  mode: "online" | "in-person" | "blended";
  seats: number;
};

export const EMPTY_DETAILS: IntentDetails = {
  stage: "idea", pathways: [], interests: [],
  sellAs: "individual", shop: "", offer: "service", category: "design", coverage: "Dhaka",
  company: "", buyerType: "sme", needs: [],
  orgName: "", orgKind: "institution", mode: "blended", seats: 60,
};

export const ACCENT: Record<Intent, string> = { learn: "#0f6b5a", sell: "#1d7340", buy: "#3f7a2a", institution: "#0c4b3f" };

export function detailsValid(i: Intent, d: IntentDetails) {
  if (i === "learn") return d.pathways.length > 0;
  if (i === "sell") return d.shop.trim().length >= 2;
  if (i === "buy") return d.company.trim().length >= 2 && d.needs.length > 0;
  return d.orgName.trim().length >= 2;
}

/* ---------- context so the left panel can follow the form ---------- */
type PanelState = { intent: Intent; d: IntentDetails; name: string } | null;
export const AuthPanelCtx = createContext<{ panel: PanelState; setPanel: (p: PanelState) => void }>({ panel: null, setPanel: () => {} });
export const useAuthPanel = () => useContext(AuthPanelCtx);

/* ---------- small building blocks ---------- */
function Tile({ on, onClick, icon, title, sub, accent }: { on: boolean; onClick: () => void; icon: React.ReactNode; title: string; sub?: string; accent: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={cn("relative flex min-w-0 items-start gap-3 rounded-2xl border bg-surface p-3.5 text-left transition-all", on ? "shadow-[0_10px_24px_-16px_rgba(16,24,40,0.5)]" : "border-line hover:border-ink-200")}
      style={on ? { borderColor: accent, boxShadow: `0 0 0 1px ${accent}` } : undefined}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: on ? accent : "#f1f4f2", color: on ? "#fff" : "#5b6472" }}>{icon}</span>
      <span className="min-w-0">
        <span className="block text-[13.5px] leading-tight font-semibold text-ink-900">{title}</span>
        {sub && <span className="mt-0.5 block text-[12px] leading-snug text-ink-500">{sub}</span>}
      </span>
      {on && <span className="absolute top-2 right-2 flex h-4 w-4 items-center justify-center rounded-full text-white" style={{ background: accent }}><Check className="h-3 w-3" /></span>}
    </button>
  );
}

function Chip({ on, onClick, children, accent }: { on: boolean; onClick: () => void; children: React.ReactNode; accent: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={cn("rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors", on ? "text-white" : "border-line bg-surface text-ink-700 hover:border-ink-200")}
      style={on ? { background: accent, borderColor: accent } : undefined}>{children}</button>
  );
}

function Seg<T extends string>({ value, onChange, options, accent }: { value: T; onChange: (v: T) => void; options: { v: T; l: string; icon?: React.ReactNode }[]; accent: string }) {
  return (
    <div className="flex rounded-2xl bg-ink-50 p-1" role="radiogroup">
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={value === o.v} onClick={() => onChange(o.v)} className="relative flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[13px] font-medium">
          {value === o.v && <motion.span layoutId={`seg-${options.map((x) => x.v).join("")}`} className="absolute inset-0 rounded-xl bg-surface shadow-[0_2px_8px_-4px_rgba(16,24,40,0.35)]" />}
          <span className="relative flex items-center gap-1.5" style={{ color: value === o.v ? accent : "#5b6472" }}>{o.icon}{o.l}</span>
        </button>
      ))}
    </div>
  );
}

const Label = ({ children, hint }: { children: React.ReactNode; hint?: string }) => (
  <p className="mb-2 flex items-baseline justify-between gap-2 text-[13px] font-semibold text-ink-900">{children}{hint && <span className="text-[11px] font-normal text-ink-400">{hint}</span>}</p>
);
const TextIn = (p: React.InputHTMLAttributes<HTMLInputElement>) => <input {...p} className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[14px] outline-none placeholder:text-ink-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20" />;

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

/* ---------- the four forms ---------- */
export function IntentForm({ intent, d, set }: { intent: Intent; d: IntentDetails; set: (p: Partial<IntentDetails>) => void }) {
  const { tx, L, lang } = useI18n();
  const a = ACCENT[intent];
  const cats = categories.filter((c) => c.active);

  if (intent === "learn") {
    const stages = [
      { v: "idea" as const, l: tx("Just an idea", "শুধু আইডিয়া"), icon: <Lightbulb className="h-4 w-4" /> },
      { v: "side" as const, l: tx("Side hustle", "পাশাপাশি চলে"), icon: <Clock className="h-4 w-4" /> },
      { v: "running" as const, l: tx("Running", "চালু আছে"), icon: <Store className="h-4 w-4" /> },
      { v: "growing" as const, l: tx("Growing", "বাড়ছে"), icon: <TrendingUp className="h-4 w-4" /> },
    ];
    const idx = stages.findIndex((s) => s.v === d.stage);
    const paths = [
      { v: "service" as const, l: tx("Service business", "সেবা ব্যবসা"), icon: <Wrench className="h-4 w-4" /> },
      { v: "product" as const, l: tx("Product business", "পণ্য ব্যবসা"), icon: <Package className="h-4 w-4" /> },
      { v: "freelance" as const, l: tx("Freelancing", "ফ্রিল্যান্সিং"), icon: <Laptop className="h-4 w-4" /> },
      { v: "sme-digital" as const, l: tx("Take my shop online", "দোকান অনলাইনে"), icon: <Store className="h-4 w-4" /> },
      { v: "startup" as const, l: tx("Startup", "স্টার্টআপ"), icon: <Rocket className="h-4 w-4" /> },
    ];
    return (
      <div className="space-y-6">
        <div>
          <Label>{tx("Where are you today?", "আপনি এখন কোথায়?")}</Label>
          <div className="relative grid grid-cols-4 gap-1.5">
            <div className="absolute top-[22px] right-[12%] left-[12%] h-0.5 bg-ink-100" aria-hidden />
            <motion.div className="absolute top-[22px] left-[12%] h-0.5 origin-left" style={{ background: a }} animate={{ width: `${(idx / 3) * 76}%` }} aria-hidden />
            {stages.map((s, k) => (
              <button key={s.v} type="button" onClick={() => set({ stage: s.v })} aria-pressed={d.stage === s.v} className="relative flex flex-col items-center gap-1.5 text-center">
                <span className={cn("flex h-11 w-11 items-center justify-center rounded-full border-2 bg-surface transition-colors")} style={{ borderColor: k <= idx ? a : "#e3e7ea", color: k <= idx ? (k === idx ? "#fff" : a) : "#9aa3ad", background: k === idx ? a : "#fff" }}>{s.icon}</span>
                <span className={cn("text-[11.5px] leading-tight", d.stage === s.v ? "font-semibold text-ink-900" : "text-ink-500")}>{s.l}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <Label hint={tx("Pick one or more", "এক বা একাধিক")}>{tx("Which path fits you?", "কোন পথ আপনার?")}</Label>
          <div className="grid grid-cols-2 gap-2">
            {paths.map((p) => <Tile key={p.v} accent={a} on={d.pathways.includes(p.v)} onClick={() => set({ pathways: toggle(d.pathways, p.v) })} icon={p.icon} title={p.l} />)}
          </div>
        </div>
        <div>
          <Label hint={tx("Optional", "ঐচ্ছিক")}>{tx("What interests you?", "কী নিয়ে আগ্রহ?")}</Label>
          <div className="flex flex-wrap gap-1.5">
            {cats.map((c) => <Chip key={c.id} accent={a} on={d.interests.includes(c.id)} onClick={() => set({ interests: toggle(d.interests, c.id) })}>{L(c.name)}</Chip>)}
          </div>
        </div>
      </div>
    );
  }

  if (intent === "sell") {
    return (
      <div className="space-y-5">
        <Seg accent={a} value={d.sellAs} onChange={(v) => set({ sellAs: v })} options={[{ v: "individual", l: tx("Individual / freelancer", "ব্যক্তি / ফ্রিল্যান্সার"), icon: <Users className="h-4 w-4" /> }, { v: "business", l: tx("Registered business", "নিবন্ধিত ব্যবসা"), icon: <Briefcase className="h-4 w-4" /> }]} />
        <div>
          <Label>{d.sellAs === "business" ? tx("Business name", "ব্যবসার নাম") : tx("Shop or profile name", "দোকান বা প্রোফাইলের নাম")}</Label>
          <TextIn value={d.shop} onChange={(e) => set({ shop: e.target.value })} placeholder={tx("e.g. Nakshi Threads", "যেমন নকশি থ্রেডস")} aria-label={tx("Shop name", "দোকানের নাম")} />
        </div>
        <div>
          <Label>{tx("What will you sell?", "কী বিক্রি করবেন?")}</Label>
          <div className="grid grid-cols-2 gap-2">
            <Tile accent={a} on={d.offer === "service"} onClick={() => set({ offer: "service" })} icon={<Wrench className="h-4 w-4" />} title={tx("Services", "সেবা")} sub={tx("Design, accounts, training…", "ডিজাইন, হিসাব, প্রশিক্ষণ…")} />
            <Tile accent={a} on={d.offer === "product"} onClick={() => set({ offer: "product" })} icon={<Box className="h-4 w-4" />} title={tx("Products", "পণ্য")} sub={tx("Crafts, food, textiles…", "হস্তশিল্প, খাবার, বস্ত্র…")} />
          </div>
        </div>
        <div>
          <Label>{tx("Main category", "প্রধান ক্যাটাগরি")}</Label>
          <div className="flex flex-wrap gap-1.5">{cats.map((c) => <Chip key={c.id} accent={a} on={d.category === c.id} onClick={() => set({ category: c.id })}>{L(c.name)}</Chip>)}</div>
        </div>
        <div>
          <Label>{tx("Where can you deliver?", "কোথায় সেবা/ডেলিভারি দেবেন?")}</Label>
          <div className="relative">
            <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <select value={d.coverage} onChange={(e) => set({ coverage: e.target.value })} aria-label={tx("Coverage", "কভারেজ")} className="h-11 w-full appearance-none rounded-xl border border-line bg-surface pr-3 pl-9 text-[14px] outline-none focus:border-brand-500">
              <option value="all">{tx("All Bangladesh", "সারা বাংলাদেশ")}</option>
              {DISTRICTS.map((x) => <option key={x} value={x}>{lang === "bn" ? DISTRICTS_BN[x] : x}</option>)}
            </select>
          </div>
        </div>
      </div>
    );
  }

  if (intent === "buy") {
    return (
      <div className="space-y-5">
        <div>
          <Label>{tx("Company name", "প্রতিষ্ঠানের নাম")}</Label>
          <TextIn value={d.company} onChange={(e) => set({ company: e.target.value })} placeholder={tx("e.g. Meghna Foods Ltd", "যেমন মেঘনা ফুডস লিমিটেড")} aria-label={tx("Company name", "প্রতিষ্ঠানের নাম")} />
        </div>
        <div>
          <Label>{tx("Your organisation is", "আপনার প্রতিষ্ঠান")}</Label>
          <div className="grid grid-cols-2 gap-2">
            <Tile accent={a} on={d.buyerType === "sme"} onClick={() => set({ buyerType: "sme" })} icon={<Store className="h-4 w-4" />} title={tx("Small business (SME)", "ছোট ব্যবসা (এসএমই)")} />
            <Tile accent={a} on={d.buyerType === "corporate"} onClick={() => set({ buyerType: "corporate" })} icon={<Building2 className="h-4 w-4" />} title={tx("Corporate buyer", "কর্পোরেট ক্রেতা")} />
          </div>
        </div>
        <div>
          <Label hint={tx("Pick one or more", "এক বা একাধিক")}>{tx("What do you usually buy?", "সাধারণত কী কেনেন?")}</Label>
          <div className="grid grid-cols-2 gap-1.5">
            {cats.map((c) => {
              const on = d.needs.includes(c.id);
              return (
                <button key={c.id} type="button" aria-pressed={on} onClick={() => set({ needs: toggle(d.needs, c.id) })} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[12.5px] font-medium transition-colors", on ? "bg-brand-50 text-ink-900" : "border-line bg-surface text-ink-700 hover:border-ink-200")} style={on ? { borderColor: a } : undefined}>
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded border" style={{ borderColor: on ? a : "#cfd5db", background: on ? a : "#fff" }}>{on && <Check className="h-3 w-3 text-white" />}</span>
                  <span className="truncate">{L(c.name)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <Label>{tx("Organisation name", "প্রতিষ্ঠানের নাম")}</Label>
        <TextIn value={d.orgName} onChange={(e) => set({ orgName: e.target.value })} placeholder={tx("e.g. Rangpur Youth Skills Foundation", "যেমন রংপুর ইয়ুথ স্কিলস ফাউন্ডেশন")} aria-label={tx("Organisation name", "প্রতিষ্ঠানের নাম")} />
      </div>
      <div>
        <Label>{tx("You are", "আপনি")}</Label>
        <div className="grid grid-cols-3 gap-2">
          {([["institution", tx("Institution or NGO", "প্রতিষ্ঠান বা এনজিও"), <GraduationCap key="i" className="h-4 w-4" />], ["training", tx("Training partner", "প্রশিক্ষণ পার্টনার"), <Handshake key="t" className="h-4 w-4" />], ["sponsor", tx("Corporate sponsor", "কর্পোরেট স্পনসর"), <Building2 key="s" className="h-4 w-4" />]] as const).map(([v, l, ic]) => (
            <button key={v} type="button" aria-pressed={d.orgKind === v} onClick={() => set({ orgKind: v })} className={cn("flex flex-col items-center gap-2 rounded-2xl border px-2 py-3.5 text-center text-[12px] leading-tight font-medium transition-all", d.orgKind === v ? "text-ink-900" : "border-line text-ink-600 hover:border-ink-200")} style={d.orgKind === v ? { borderColor: a, boxShadow: `0 0 0 1px ${a}`, background: "#eef7f4" } : undefined}>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: d.orgKind === v ? a : "#f1f4f2", color: d.orgKind === v ? "#fff" : "#5b6472" }}>{ic}</span>{l}
            </button>
          ))}
        </div>
      </div>
      <div>
        <Label>{tx("How will cohorts run?", "ব্যাচ কীভাবে চলবে?")}</Label>
        <Seg accent={a} value={d.mode} onChange={(v) => set({ mode: v })} options={[{ v: "online", l: tx("Online", "অনলাইন") }, { v: "in-person", l: tx("In person", "সরাসরি") }, { v: "blended", l: tx("Blended", "মিশ্র") }]} />
      </div>
      <div>
        <Label hint={tx("You can change this later", "পরে বদলানো যাবে")}>{tx("Learners in your first cohort", "প্রথম ব্যাচে শিক্ষার্থী")}</Label>
        <div className="flex items-center gap-4">
          <input type="range" min={10} max={300} step={10} value={d.seats} onChange={(e) => set({ seats: Number(e.target.value) })} aria-label={tx("Seats", "আসন")} className="flex-1" style={{ accentColor: a }} />
          <span className="w-14 rounded-lg bg-brand-50 py-1.5 text-center text-[15px] font-semibold tabular text-brand-600">{d.seats}</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- left-panel previews (sample screens that follow the form) ---------- */
const card = "rounded-[22px] bg-white p-5 text-ink-900 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]";

export function IntentPreview({ intent, d, name }: { intent: Intent; d: IntentDetails; name: string }) {
  const { tx, L, lang, num } = useI18n();
  const reduce = useReducedMotion();
  const a = ACCENT[intent];
  const cat = (id: string) => L(categories.find((c) => c.id === id)?.name ?? { en: id, bn: id });
  const pop = { initial: reduce ? false : { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 } } as const;

  if (intent === "learn") {
    const pl: Record<string, [string, string]> = { service: ["Service business", "সেবা ব্যবসা"], product: ["Product business", "পণ্য ব্যবসা"], freelance: ["Freelancing", "ফ্রিল্যান্সিং"], "sme-digital": ["Shop online", "দোকান অনলাইনে"], startup: ["Startup", "স্টার্টআপ"] };
    const steps = [tx("Readiness check", "প্রস্তুতি যাচাই"), tx(d.pathways.includes("freelance") ? "Freelancing basics course" : d.pathways.includes("product") ? "Product pricing course" : "Business Foundations course", d.pathways.includes("freelance") ? "ফ্রিল্যান্সিং বেসিক কোর্স" : d.pathways.includes("product") ? "পণ্যের দাম নির্ধারণ কোর্স" : "ব্যবসার ভিত্তি কোর্স"), tx("First offer in Business Studio", "বিজনেস স্টুডিওতে প্রথম অফার")];
    return (
      <div className="w-[300px] space-y-3">
        <div className={card}>
          <p className="text-[11.5px] text-ink-500">{tx("Your starting plan", "আপনার শুরুর পরিকল্পনা")}</p>
          <p className="mt-0.5 truncate text-[16px] font-semibold">{name || tx("Hi there", "স্বাগতম")}</p>
          <div className="mt-3 flex min-h-[28px] flex-wrap gap-1.5">
            <AnimatePresence initial={false}>
              {d.pathways.length === 0 ? <motion.span key="none" {...pop} className="text-[12px] text-ink-400">{tx("Pick a path →", "একটি পথ বাছুন →")}</motion.span>
                : d.pathways.map((p) => <motion.span key={p} layout {...pop} className="rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-white" style={{ background: a }}>{lang === "bn" ? pl[p][1] : pl[p][0]}</motion.span>)}
            </AnimatePresence>
          </div>
          <ol className="mt-4 space-y-2.5">
            {steps.map((s, k) => (
              <li key={k} className="flex items-center gap-2.5 text-[12.5px]">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold" style={{ background: k === 0 ? a : "#e6f3ee", color: k === 0 ? "#fff" : a }}>{num(k + 1)}</span>
                <AnimatePresence mode="wait"><motion.span key={s} {...pop} className="truncate">{s}</motion.span></AnimatePresence>
              </li>
            ))}
          </ol>
        </div>
        {d.interests.length > 0 && (
          <motion.div {...pop} className="ml-8 rounded-2xl bg-white/95 px-4 py-3 text-[12px] text-ink-700 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.6)]">
            <span className="text-ink-500">{tx("Courses about ", "কোর্স: ")}</span><b>{d.interests.slice(0, 2).map(cat).join(", ")}</b>{d.interests.length > 2 && ` +${num(d.interests.length - 2)}`}
          </motion.div>
        )}
      </div>
    );
  }

  if (intent === "sell") {
    const shop = d.shop.trim() || tx("Your shop", "আপনার দোকান");
    return (
      <div className="w-[300px] space-y-3">
        <div className={card}>
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[18px] font-bold text-white" style={{ background: a }}>{shop.charAt(0).toUpperCase()}</span>
            <div className="min-w-0">
              <p className="truncate text-[16px] font-semibold">{shop}</p>
              <p className="flex items-center gap-1 text-[11.5px] text-ink-500"><MapPin className="h-3 w-3" />{d.coverage === "all" ? tx("All Bangladesh", "সারা বাংলাদেশ") : lang === "bn" ? DISTRICTS_BN[d.coverage] : d.coverage}</p>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-ink-50 px-3 py-2.5 text-[12px]">
            <span className="flex items-center gap-1.5 text-ink-600">{d.offer === "service" ? <Wrench className="h-3.5 w-3.5" /> : <Box className="h-3.5 w-3.5" />}{cat(d.category)}</span>
            <span className="font-medium" style={{ color: a }}>{d.offer === "service" ? tx("Services", "সেবা") : tx("Products", "পণ্য")}</span>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-gold-400/70 bg-gold-50/60 px-3 py-2.5 text-[12px] text-ink-700">
            <ShieldCheck className="h-4 w-4 text-gold-600" />
            <span>{d.sellAs === "business" ? tx("Business verification: trade licence next", "ব্যবসা যাচাই: পরে ট্রেড লাইসেন্স") : tx("Seller verification: ID check next", "বিক্রেতা যাচাই: পরে পরিচয় যাচাই")}</span>
          </div>
        </div>
        <motion.div {...pop} className="ml-8 flex items-center gap-2 rounded-2xl bg-white/95 px-4 py-3 text-[12px] text-ink-700 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.6)]">
          <FileText className="h-4 w-4" style={{ color: a }} />{tx("First listing: draft until moderation", "প্রথম লিস্টিং: মডারেশন পর্যন্ত খসড়া")}
        </motion.div>
      </div>
    );
  }

  if (intent === "buy") {
    const co = d.company.trim() || tx("Your company", "আপনার প্রতিষ্ঠান");
    return (
      <div className="w-[300px] space-y-3">
        <div className={card}>
          <div className="flex items-center justify-between text-[11.5px] text-ink-500"><span>{tx("Request for quotation", "কোটেশন অনুরোধ")}</span><span className="tabular">RFQ-····</span></div>
          <p className="mt-1 truncate text-[16px] font-semibold">{co}</p>
          <p className="text-[11.5px] text-ink-500">{d.buyerType === "corporate" ? tx("Corporate buyer", "কর্পোরেট ক্রেতা") : tx("Small business", "ছোট ব্যবসা")}</p>
          <div className="mt-3 flex min-h-[28px] flex-wrap gap-1.5">
            <AnimatePresence initial={false}>
              {d.needs.length === 0 ? <motion.span key="none" {...pop} className="text-[12px] text-ink-400">{tx("Pick what you buy →", "কী কেনেন বাছুন →")}</motion.span>
                : d.needs.slice(0, 4).map((n) => <motion.span key={n} layout {...pop} className="rounded-full bg-brand-50 px-2.5 py-1 text-[11.5px] font-semibold text-brand-600">{cat(n)}</motion.span>)}
            </AnimatePresence>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-1.5 text-center text-[10.5px] text-ink-500">
            {[tx("Scope", "কাজের পরিধি"), tx("Budget", "বাজেট"), tx("Deadline", "সময়সীমা")].map((x) => <span key={x} className="rounded-lg bg-ink-50 px-1 py-2">{x}</span>)}
          </div>
        </div>
        <motion.div {...pop} className="ml-8 flex items-center gap-2 rounded-2xl bg-white/95 px-4 py-3 text-[12px] text-ink-700 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.6)]">
          <BadgeCheck className="h-4 w-4 text-success-600" />{tx("Quotes come from verified sellers", "যাচাইকৃত বিক্রেতাদের কাছ থেকে কোট")}
        </motion.div>
      </div>
    );
  }

  const org = d.orgName.trim() || tx("Your organisation", "আপনার প্রতিষ্ঠান");
  const funnel = [
    [tx("Enrolled", "ভর্তি"), d.seats],
    [tx("Completed", "সম্পন্ন"), Math.round(d.seats * 0.7)],
    [tx("Launched", "চালু"), Math.round(d.seats * 0.35)],
    [tx("First sale", "প্রথম বিক্রি"), Math.round(d.seats * 0.18)],
  ] as const;
  return (
    <div className="w-[300px] space-y-3">
      <div className={card}>
        <div className="flex items-center justify-between text-[11.5px] text-ink-500"><span>{tx("Sponsor report", "স্পনসর রিপোর্ট")}</span><span className="rounded-full bg-brand-50 px-2 py-0.5 font-semibold text-brand-600">{tx("Sample", "নমুনা")}</span></div>
        <p className="mt-1 truncate text-[16px] font-semibold">{org}</p>
        <p className="text-[11.5px] text-ink-500">{d.mode === "online" ? tx("Online cohort", "অনলাইন ব্যাচ") : d.mode === "in-person" ? tx("In-person cohort", "সরাসরি ব্যাচ") : tx("Blended cohort", "মিশ্র ব্যাচ")} · {num(d.seats)} {tx("seats", "আসন")}</p>
        <div className="mt-4 space-y-2">
          {funnel.map(([l, v], k) => (
            <div key={k} className="flex items-center gap-2 text-[11.5px]">
              <span className="w-[70px] shrink-0 text-ink-500">{l}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-50"><motion.div className="h-full rounded-full" style={{ background: k === 3 ? "#c8f169" : a, opacity: k === 3 ? 1 : 1 - k * 0.2 }} animate={{ width: `${(v / Math.max(1, d.seats)) * 100}%` }} transition={{ duration: 0.5 }} /></div>
              <span className="w-8 text-right font-semibold tabular">{num(v)}</span>
            </div>
          ))}
        </div>
      </div>
      <motion.div {...pop} className="ml-8 flex items-center gap-2 rounded-2xl bg-white/95 px-4 py-3 text-[12px] text-ink-700 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.6)]">
        <Sprout className="h-4 w-4" style={{ color: a }} />{tx("Next: verify your organisation, then open cohorts", "পরে: প্রতিষ্ঠান যাচাই, তারপর ব্যাচ")}
      </motion.div>
    </div>
  );
}

export const INTENT_HEAD: Record<Intent, { icon: React.ReactNode; en: [string, string]; bn: [string, string] }> = {
  learn: { icon: <GraduationCap className="h-4 w-4" />, en: ["Let's shape your path", "A few taps. We use this to suggest courses and tasks."], bn: ["চলুন আপনার পথ সাজাই", "কয়েকটি ট্যাপ। এ দিয়ে কোর্স ও কাজ সাজেস্ট করা হবে।"] },
  sell: { icon: <Store className="h-4 w-4" />, en: ["Set up your shop", "Tell buyers who you are and what you offer."], bn: ["আপনার দোকান সাজান", "ক্রেতাদের জানান আপনি কে ও কী দেন।"] },
  buy: { icon: <ShoppingBag className="h-4 w-4" />, en: ["Tell us about your company", "We match your requests with the right sellers."], bn: ["আপনার প্রতিষ্ঠান সম্পর্কে বলুন", "আপনার অনুরোধ সঠিক বিক্রেতার কাছে যাবে।"] },
  institution: { icon: <Building2 className="h-4 w-4" />, en: ["Set up your organisation", "Your first cohort and sponsor report start here."], bn: ["আপনার প্রতিষ্ঠান সাজান", "প্রথম ব্যাচ ও স্পনসর রিপোর্ট এখান থেকেই।"] },
};
