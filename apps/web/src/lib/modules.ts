/** Per-module accent colours. Base stays teal + ivory; gold is for buttons and highlights only. */
export type ModuleKey = "academy" | "studio" | "market" | "inst";

export const MODULE_ACCENT: Record<ModuleKey, { text: string; bg: string; bar: string; hex: string }> = {
  academy: { text: "text-academy-600", bg: "bg-academy-50", bar: "bg-academy-600", hex: "#3c4aa8" },
  studio: { text: "text-studio-600", bg: "bg-studio-50", bar: "bg-studio-600", hex: "#b04a1e" },
  market: { text: "text-market-600", bg: "bg-market-50", bar: "bg-market-600", hex: "#1d7340" },
  inst: { text: "text-inst-600", bg: "bg-inst-50", bar: "bg-inst-600", hex: "#7a3670" },
};

const PREFIXES: [string, ModuleKey][] = [
  ["/app/learn", "academy"], ["/app/train", "academy"], ["/app/mentoring", "academy"], ["/app/mentors", "academy"], ["/app/content", "academy"], ["/programmes", "academy"], ["/app/courses", "academy"],
  ["/app/studio", "studio"], ["/app/start", "studio"], ["/app/portfolio", "studio"], ["/app/milestones", "studio"], ["/app/incubation", "studio"],
  ["/app/sell", "market"], ["/app/buy", "market"], ["/app/orders", "market"], ["/app/sme", "market"], ["/app/checkout", "market"], ["/marketplace", "market"], ["/app/marketplace", "market"], ["/app/sellers", "market"], ["/sellers", "market"],
  ["/app/institution", "inst"], ["/institutions", "inst"],
];

export function moduleOf(path: string): ModuleKey | null {
  const hit = PREFIXES.find(([p]) => path === p || path.startsWith(p + "/"));
  return hit ? hit[1] : null;
}
