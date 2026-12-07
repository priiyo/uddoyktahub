"use client";
import { useApp } from "@/store";
import { useSession } from "@/hooks/use-session";
import { blockedBy, flagOn } from "@/lib/flags";

/** True when the feature flag is on for the signed-in person (audience: everyone / roles / cohorts). */
export function useFlag(key: string) {
  const st = useApp();
  const { role, user } = useSession();
  return flagOn(st, key, { role, userId: user?.id });
}

/** Filter for menu links: hides links whose feature is off for this person. */
export function useFlagFilter() {
  const st = useApp();
  const { role, user } = useSession();
  return (href: string) => !blockedBy(st, href, { role, userId: user?.id });
}
