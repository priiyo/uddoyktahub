"use client";
import { createContext, useContext, useEffect, useMemo } from "react";
import { useApp } from "@/store";
import { fmtBDT, fmtDate, fmtDateTime, fmtNum, fmtPct, fmtRelative, type Bi, type Lang } from "@/lib/utils";

type I18n = {
  lang: Lang;
  /** Inline bilingual string: both languages are required at every call site so none can be missed. */
  tx: (en: string, bn: string) => string;
  /** Bilingual content from data. */
  L: (b: Bi | string | undefined) => string;
  num: (n: number) => string;
  /** Fixed decimals, e.g. ratings 4.9 */
  dec: (n: number, digits?: number) => string;
  bdt: (n: number, compact?: boolean) => string;
  pct: (n: number, digits?: number) => string;
  date: (d: string | number | Date, style?: "short" | "medium" | "long" | "month") => string;
  dateTime: (d: string | number | Date) => string;
  rel: (d: string | number | Date) => string;
  /** Reference codes (order, invoice, ticket IDs) with Bangla digits in BN mode. */
  code: (s: string | undefined) => string;
};

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const lang = useApp((s) => s.lang);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const value = useMemo<I18n>(
    () => ({
      lang,
      tx: (en, bn) => (lang === "bn" ? bn : en),
      L: (b) => (b == null ? "" : typeof b === "string" ? b : lang === "bn" ? b.bn || b.en : b.en),
      num: (n) => fmtNum(n, lang),
      dec: (n, d = 1) => fmtNum(n, lang, { minimumFractionDigits: d, maximumFractionDigits: d }),
      bdt: (n, compact) => fmtBDT(n, lang, { compact }),
      pct: (n, d) => fmtPct(n, lang, d),
      date: (d, s) => fmtDate(d, lang, s),
      dateTime: (d) => fmtDateTime(d, lang),
      rel: (d) => fmtRelative(d, lang),
      code: (s) => (s == null ? "" : lang === "bn" ? s.replace(/\d/g, (x) => "০১২৩৪৫৬৭৮৯"[+x]) : s),
    }),
    [lang],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n outside provider");
  return v;
}

/** Renders a reference code (e.g. ORD-2026-1175) with Bangla digits in BN mode. */
export function Code({ v }: { v: string | undefined }) {
  return <>{useI18n().code(v)}</>;
}
