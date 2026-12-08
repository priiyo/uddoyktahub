"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n";

/** Static public routes (server metadata sets the same English title for SEO). */
const TITLES: Record<string, { en: string; bn: string }> = {
  "/programmes": {
    "en": "Academy courses",
    "bn": "একাডেমি কোর্স"
  },
  "/marketplace": {
    "en": "Marketplace",
    "bn": "মার্কেটপ্লেস"
  },
  "/institutions": {
    "en": "For institutions",
    "bn": "প্রতিষ্ঠানের জন্য"
  },
  "/plans": {
    "en": "Plans and pricing",
    "bn": "প্ল্যান ও মূল্য"
  },
  "/help": {
    "en": "Help centre",
    "bn": "সহায়তা কেন্দ্র"
  },
  "/contact": {
    "en": "Contact",
    "bn": "যোগাযোগ"
  },
  "/legal": {
    "en": "Legal",
    "bn": "আইনি তথ্য"
  },
  "/sellers": {
    "en": "Sellers",
    "bn": "বিক্রেতা"
  },
  "/verify-certificate": {
    "en": "Verify a certificate",
    "bn": "সনদ যাচাই"
  },
  "/login": {
    "en": "Sign in",
    "bn": "সাইন ইন"
  },
  "/register": {
    "en": "Sign up",
    "bn": "সাইন আপ"
  },
  "/reset-password": {
    "en": "Reset password",
    "bn": "পাসওয়ার্ড রিসেট"
  }
};

const SUFFIX = "UddoyktaHub DEMO";

/**
 * Gives every page its own browser-tab title in the current language (QA report: same title everywhere).
 * Static public routes use TITLES; every other page (dashboards, course and listing details) uses its <h1>.
 */
export function RouteTitle() {
  const path = usePathname() || "/";
  const { lang } = useI18n();
  useEffect(() => {
    const compute = (): string | null => {
      if (path === "/") return lang === "bn" ? "উদ্যোক্তাহাব বাংলাদেশ · ডেমো" : "UddoyktaHub Bangladesh · DEMO prototype";
      const fixed = TITLES[path];
      if (fixed) return `${fixed[lang]} · ${SUFFIX}`;
      const h = document.querySelector("main h1, h1")?.textContent?.trim();
      return h ? `${h.length > 60 ? h.slice(0, 57) + "…" : h} · ${SUFFIX}` : null;
    };
    const apply = () => { const t = compute(); if (t && document.title !== t) document.title = t; };
    apply();
    // Next.js may write the layout title after us; keep ours. Body is watched briefly for a late <h1>.
    const head = new MutationObserver(apply);
    head.observe(document.head, { subtree: true, childList: true, characterData: true });
    const body = new MutationObserver(apply);
    body.observe(document.body, { childList: true, subtree: true });
    const t = setTimeout(() => body.disconnect(), 5000);
    return () => { head.disconnect(); body.disconnect(); clearTimeout(t); };
  }, [path, lang]);
  return null;
}
