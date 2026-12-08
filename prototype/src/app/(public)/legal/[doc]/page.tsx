"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "motion/react";
import { FileText } from "lucide-react";
import { useI18n } from "@/i18n";
import { SimNotice } from "@/components/ui/demo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LEGAL_DOCS } from "@/data/legal";

/** P-09 Legal documents (FR-IAM-009 versioned acceptance). Text is a plain-language DRAFT for the prototype, not legal advice and not approved. */
export default function LegalDoc() {
  const { tx, L, date } = useI18n();
  const { doc } = useParams<{ doc: string }>();
  const d = LEGAL_DOCS.find((x) => x.id === doc);
  return (
    <div className="mx-auto grid grid-cols-1 max-w-5xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[220px_1fr]">
      <nav aria-label={tx("Legal documents", "আইনি নথি")} className="md:sticky md:top-20 md:self-start">
        <p className="mb-2 text-[12px] font-semibold tracking-wide text-ink-500 uppercase">{tx("Policies", "নীতিমালা")}</p>
        <ul className="flex flex-wrap gap-1 md:flex-col">{LEGAL_DOCS.map((x) => (
          <li key={x.id}><Link href={`/legal/${x.id}`} aria-current={x.id === doc ? "page" : undefined} className={cn("block rounded-md px-3 py-2 text-[13.5px] font-medium", x.id === doc ? "bg-ink-900 text-white" : "text-ink-700 hover:bg-ink-100")}>{L(x.title)}</Link></li>
        ))}</ul>
      </nav>
      {d ? (
        <motion.article key={d.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-2 text-[12.5px] text-ink-500"><FileText className="h-4 w-4" />{d.version} · {tx("updated", "হালনাগাদ")} {date(d.updated)}</div>
          <h1 className="mt-1 text-[28px] font-semibold tracking-[-0.03em] text-ink-900">{L(d.title)}</h1>
          <SimNotice className="mt-4">{tx("DRAFT for the prototype. Plain-language summary only, not legal text and not approved. Final wording needs legal review.", "প্রোটোটাইপের জন্য খসড়া। শুধু সহজ ভাষার সারাংশ, আইনি পাঠ নয় এবং অনুমোদিত নয়। চূড়ান্ত ভাষার জন্য আইনি পর্যালোচনা দরকার।")}</SimNotice>
          <div className="mt-6 space-y-6">{d.sections.map((s, i) => (
            <section key={i}><h2 className="text-[17px] font-semibold text-ink-900">{i + 1}. {L(s.h)}</h2><p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-700">{L(s.p)}</p>{s.ref && <p className="mt-1 text-[11.5px] text-ink-400">{tx("Source", "উৎস")}: SRS {s.ref}</p>}</section>
          ))}</div>
        </motion.article>
      ) : (
        <div className="py-16 text-center"><p className="text-ink-700">{tx("This document does not exist.", "এই নথিটি নেই।")}</p><Link href="/legal/terms"><Button className="mt-4">{tx("Read the Terms", "শর্তাবলি পড়ুন")}</Button></Link></div>
      )}
    </div>
  );
}
