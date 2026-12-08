"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Info, ListTree } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import trace from "@/data/trace/dashboards.json";
import { useI18n } from "@/i18n";
import { StatusTag } from "@/components/ui/demo";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "./page-header";
import { cn } from "@/lib/utils";

type Fn = { name: string; support: string; refs: string; status: "A" | "B" | "C" | "D" | "E"; note: string };
type Dash = { id: string; name: string; users: string; route: string; functions: Fn[] };
export const DASHBOARDS = trace.dashboards as Dash[];
export const DASH_ADDITIONS = trace.additions as { dashboard: string; name: string; support: string; refs: string; status: "A" | "B" | "C" | "D" | "E" }[];

const NAMES_BN: Record<string, string> = {
  D01: "সুপার অ্যাডমিন", D02: "অপারেশনস ও শাসন", D03: "প্রতিষ্ঠান / কর্মসূচি", D04: "প্রশিক্ষক / মেন্টর", D05: "শিক্ষার্থী", D06: "উদ্যোক্তা",
  D07: "ফ্রিল্যান্সার", D08: "এসএমই / ব্যবসার মালিক", D09: "বিজনেস স্টুডিও", D10: "মার্কেটপ্লেস / বিক্রেতা", D11: "ক্রেতা / কর্পোরেট", D12: "ইনকিউবেশন ও অ্যাক্সেলারেটর",
  D13: "পেমেন্ট ও ফাইন্যান্স", D14: "কাস্টমার সাপোর্ট", D15: "বিশ্লেষণ ও প্রভাব", D16: "কনটেন্ট ও জ্ঞানভান্ডার", D17: "মার্কেটিং ও এনগেজমেন্ট", D18: "এপিআই ও ইন্টিগ্রেশন পর্যবেক্ষণ",
  D19: "নিরাপত্তা ও নিরীক্ষা", D20: "সিস্টেম ও ডেভঅপস",
};
export function dashName(id: string, lang: "en" | "bn") {
  const d = DASHBOARDS.find((x) => x.id === id);
  return lang === "bn" ? NAMES_BN[id] : d?.name ?? id;
}

/** Shows exactly which Appendix F functions this dashboard covers and how (A–E), plus any blueprint additions kept separate. */
export function FunctionPanel({ id }: { id: string }) {
  const { tx } = useI18n();
  const [open, setOpen] = useState(false);
  const d = DASHBOARDS.find((x) => x.id === id);
  if (!d) return null;
  const adds = DASH_ADDITIONS.filter((a) => a.dashboard === id);
  const counts = d.functions.reduce<Record<string, number>>((a, f) => ((a[f.status] = (a[f.status] ?? 0) + 1), a), {});
  return (
    <div className="mb-6 overflow-hidden rounded-lg border border-line bg-surface">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13px] hover:bg-ink-50/60">
        <ListTree className="h-4 w-4 text-ink-400" />
        <span className="font-medium text-ink-800">{tx("SRS Appendix F functions on this dashboard", "এই ড্যাশবোর্ডে SRS পরিশিষ্ট F-এর ফাংশন")}</span>
        <span className="hidden gap-1 sm:flex">
          {Object.entries(counts).map(([k, v]) => (
            <span key={k} className="rounded bg-ink-100 px-1.5 text-[11px] font-semibold text-ink-600 tabular">
              {k}×{v}
            </span>
          ))}
        </span>
        <ChevronDown className={cn("ml-auto h-4 w-4 text-ink-400 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
            <ul className="divide-y divide-line border-t border-line">
              {d.functions.map((f) => (
                <li key={f.name} className="flex flex-col gap-1 px-4 py-2.5 text-[12.5px] sm:flex-row sm:items-center sm:gap-3">
                  <span className="w-48 shrink-0 font-medium text-ink-900 capitalize">{f.name}</span>
                  <StatusTag status={f.status} />
                  <span className="text-ink-500">{f.support}</span>
                  <span className="text-ink-400 sm:ml-auto sm:text-right">{f.refs}{f.note ? ` · ${f.note}` : ""}</span>
                </li>
              ))}
              {adds.map((a) => (
                <li key={a.name} className="flex flex-col gap-1 bg-gold-50/50 px-4 py-2.5 text-[12.5px] sm:flex-row sm:items-center sm:gap-3">
                  <span className="w-48 shrink-0 font-medium text-ink-900">{a.name}</span>
                  <StatusTag status={a.status} />
                  <Badge tone="gold">{tx("Blueprint addition, not in App F", "ব্লুপ্রিন্ট সংযোজন, পরিশিষ্ট F-এ নেই")}</Badge>
                  <span className="text-ink-400 sm:ml-auto">{a.refs}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function DashHeader({ id, title, subtitle, actions }: { id: string; title?: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  const { lang, tx } = useI18n();
  return (
    <>
      <PageHeader
        title={title ?? dashName(id, lang)}
        subtitle={subtitle}
        actions={actions}
      />
    </>
  );
}

/** Stands in for a function that is UI-only or needs a decision. Kept to one quiet line; the reason sits behind the info icon. */
export function PlaceholderPanel({ title, status, note, children }: { title: string; status: "C" | "D" | "E" | "B"; note: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-2 rounded-xl border border-dashed border-line-strong bg-surface/60 px-3.5 py-2.5">
      <h3 className="text-[13.5px] font-semibold text-ink-800">{title}</h3>
      <StatusTag status={status} />
      <InfoNote note={note} />
      {children && <div className="ml-auto">{children}</div>}
    </div>
  );
}

/** Small (i) button that shows a note on hover and toggles it on tap (phones have no hover). */
export function InfoNote({ note }: { note: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tooltip content={note}>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={typeof note === "string" ? note : "Info"} className="rounded-full p-0.5 text-ink-400 hover:text-ink-700"><Info className="h-3.5 w-3.5" /></button>
      </Tooltip>
      {open && <p className="basis-full text-[12px] leading-snug text-ink-500">{note}</p>}
    </>
  );
}
