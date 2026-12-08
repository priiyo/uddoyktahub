"use client";
import { useHydrated } from "@/hooks/use-session";

/**
 * Renders store-driven content only after the persisted demo store is loaded in the browser.
 * The server renders the seed, but the browser may hold different saved demo data (and seed dates move with the clock),
 * so rendering both would give React hydration mismatches. The fallback (usually the route's loading skeleton) is shown meanwhile.
 */
export function AfterHydration({ children, fallback }: { children: React.ReactNode; fallback: React.ReactNode }) {
  const hydrated = useHydrated();
  return <>{hydrated ? children : fallback}</>;
}
