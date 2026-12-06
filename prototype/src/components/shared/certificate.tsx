"use client";

import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { LogoMark } from "@/components/shared/logo";
import type { Certificate } from "@/data/types";


export function CertificateArt({ c, big }: { c: Certificate; big?: boolean }) {
  const { tx, L, date, lang } = useI18n();
  const st = useApp();
  const u = st.users.find((x) => x.id === c.userId);
  const course = st.courses.find((x) => x.id === c.courseId);
  return (
    <div className={`relative overflow-hidden rounded-lg border-[6px] border-double border-gold-300 bg-[#fffdf7] text-center ${big ? "px-8 py-10" : "px-5 py-6"}`}>
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]" aria-hidden><defs><pattern id="kp" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 11h22M11 0v22" stroke="#0f5c4d" strokeDasharray="2 3" /></pattern></defs><rect width="100%" height="100%" fill="url(#kp)" /></svg>
      <div className="relative">
        <div className="flex justify-center"><LogoMark size={big ? 40 : 30} /></div>
        <p className="mt-3 text-[11px] font-semibold tracking-[0.2em] text-gold-600 uppercase">{tx("Certificate of completion", "সমাপনী সনদ")}</p>
        <p className={`mt-3 font-semibold tracking-[-0.01em] text-ink-900 ${big ? "text-[30px]" : "text-[20px]"}`}>{u ? (lang === "bn" ? u.nameBn : u.name) : ""}</p>
        <p className="mt-2 text-[13px] text-ink-500">{tx("has successfully completed", "সফলভাবে সম্পন্ন করেছেন")}</p>
        <p className={`mt-1 font-semibold text-brand-700 ${big ? "text-[18px]" : "text-[15px]"}`}>{L(course?.title)}</p>
        <div className="mt-5 flex items-center justify-center gap-6 text-[11.5px] text-ink-500"><span>{date(c.issuedAt, "long")}</span><span className="font-mono tabular">{c.code}</span></div>
        <p className="mt-3 text-[10px] font-bold tracking-wide text-gold-600">DEMO · {tx("not a real credential", "আসল সনদ নয়")}</p>
      </div>
    </div>
  );
}

