import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type Lang = "en" | "bn";
export type Bi = { en: string; bn: string };

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
export function toBnDigits(s: string | number) {
  return String(s).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

/** Number with South-Asian (lakh/crore) grouping, Bengali digits in Bangla. */
export function fmtNum(n: number, lang: Lang, opts: Intl.NumberFormatOptions = {}) {
  const s = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0, ...opts }).format(n);
  return lang === "bn" ? toBnDigits(s) : s;
}

/** BDT money. Amounts are stored in whole taka for the demo. */
export function fmtBDT(n: number, lang: Lang, opts: { compact?: boolean } = {}) {
  if (opts.compact) {
    const abs = Math.abs(n);
    let v: string;
    if (abs >= 1e7) v = (n / 1e7).toFixed(abs >= 1e8 ? 0 : 1) + (lang === "bn" ? " কোটি" : " Cr");
    else if (abs >= 1e5) v = (n / 1e5).toFixed(abs >= 1e6 ? 0 : 1) + (lang === "bn" ? " লাখ" : " L");
    else if (abs >= 1e3) v = (n / 1e3).toFixed(abs >= 1e4 ? 0 : 1) + (lang === "bn" ? " হাজার" : "k");
    else v = String(Math.round(n));
    v = v.replace(".0 ", " ").replace(/\.0k$/, "k");
    return "৳" + (lang === "bn" ? toBnDigits(v) : v);
  }
  return "৳" + fmtNum(n, lang);
}

export function fmtPct(n: number, lang: Lang, digits = 0) {
  const s = n.toFixed(digits) + "%";
  return lang === "bn" ? toBnDigits(s) : s;
}

const TZ = "Asia/Dhaka";
export function fmtDate(iso: string | number | Date, lang: Lang, style: "short" | "medium" | "long" | "month" = "medium") {
  const d = new Date(iso);
  const opts: Intl.DateTimeFormatOptions =
    style === "month"
      ? { month: "short", timeZone: TZ }
      : style === "short"
      ? { day: "numeric", month: "short", timeZone: TZ }
      : style === "long"
        ? { day: "numeric", month: "long", year: "numeric", timeZone: TZ }
        : { day: "numeric", month: "short", year: "numeric", timeZone: TZ };
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", opts).format(d);
}
export function fmtDateTime(iso: string | number | Date, lang: Lang) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: TZ,
  }).format(d);
}
export function fmtRelative(iso: string | number | Date, lang: Lang) {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(lang === "bn" ? "bn-BD" : "en", { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), "day");
  return fmtDate(iso, lang);
}

/** Bangladesh mobile: 01XXXXXXXXX (11 digits, operator prefix 013–019). */
export const BD_PHONE = /^(?:\+?88)?01[3-9]\d{8}$/;
export function normalizeBdPhone(s: string) {
  const d = s.replace(/[^\d+]/g, "").replace(/^\+?88/, "");
  return d;
}
export function fmtBdPhone(s: string, lang: Lang = "en") {
  const d = normalizeBdPhone(s);
  const out = d.length === 11 ? `+880 ${d.slice(1, 5)}-${d.slice(5)}` : s;
  return lang === "bn" ? toBnDigits(out) : out;
}
export function maskPhone(s: string) {
  const d = normalizeBdPhone(s);
  return d.length === 11 ? `+880 ${d.slice(1, 3)}••-•••${d.slice(8)}` : "••••";
}
export function maskEmail(s: string) {
  const [u, dom] = s.split("@");
  if (!dom) return "••••";
  return `${u.slice(0, 2)}${"•".repeat(Math.max(2, u.length - 2))}@${dom}`;
}

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}
export function seqId(prefix: string, n: number, width = 4) {
  return `${prefix}-${String(n).padStart(width, "0")}`;
}
export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
}
export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}
export function sum(arr: number[]) {
  return arr.reduce((a, b) => a + b, 0);
}
export function daysFromNow(days: number, hour = 10) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}
