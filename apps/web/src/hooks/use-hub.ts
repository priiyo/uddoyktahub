"use client";
import { usePathname } from "next/navigation";

/**
 * Course catalogue and marketplace live at two addresses: the public site (/programmes, /marketplace, /sellers)
 * and inside the workspace (/app/courses, /app/marketplace, /app/sellers) so a signed-in user keeps the sidebar.
 * Links pick the address that matches where the user is now.
 */
export function hubLinks(inApp: boolean) {
  const c = inApp ? "/app/courses" : "/programmes";
  const m = inApp ? "/app/marketplace" : "/marketplace";
  const s = inApp ? "/app/sellers" : "/sellers";
  return {
    inApp,
    courses: c,
    course: (slug: string) => `${c}/${slug}`,
    market: m,
    listing: (slug: string) => `${m}/${slug}`,
    seller: (slug: string) => `${s}/${slug}`,
  };
}

export function useHub() {
  const p = usePathname() ?? "";
  return hubLinks(p === "/app" || p.startsWith("/app/"));
}
