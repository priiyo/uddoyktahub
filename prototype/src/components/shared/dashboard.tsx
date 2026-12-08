"use client";
import { useState } from "react";
import { Info } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import trace from "@/data/trace/dashboards.json";
import { useI18n } from "@/i18n";
import { StatusTag } from "@/components/ui/demo";
import { PageHeader } from "./page-header";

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

export function DashHeader({ id, title, subtitle, actions }: { id: string; title?: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  const { lang } = useI18n();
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
function InfoNote({ note }: { note: React.ReactNode }) {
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
