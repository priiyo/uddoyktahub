import requirements from "@/data/trace/requirements.json";
import screens from "@/data/trace/screens.json";
import approvals from "@/data/trace/approvals.json";
import routes from "@/data/trace/routes.json";

export type Req = { id: string; section: string; page: number; text: string; priority: string; module: string; roles: string; screen: string; status: string };
export type Screen = { id: string; code: string; route: string; workspace: string; built: "page" | "embedded" | "missing" };
export type Approval = { id: string; title: string; gate: string; status: string; blocks: string };

export const REQS = (requirements as Omit<Req, never>[]).map((r) => r);
export const statusLetter = (s: string) => s.slice(0, 1) as "A" | "B" | "C" | "D" | "E";

const norm = (r: string) => r.replace(/\[[^\]]+\]/g, "[*]").replace(/\/$/, "") || "/";
const ROUTES = new Set((routes as string[]).map(norm));

/** Whether a blueprint screen has a page in this build. Dialogs and layout parts live inside a parent page. */
export const SCREENS: Screen[] = (screens as { code: string; route: string; workspace: string }[]).map((s) => {
  const embedded = s.route.startsWith("(");
  const r = norm(s.route.split("?")[0].split(" ")[0]);
  return { id: s.code, ...s, built: embedded ? "embedded" : ROUTES.has(r) ? "page" : "missing" };
});

/** AP-20 is the only approval with a written go-ahead (prototype build only, 06 Dec 2026). Every other item stays open. */
export const APPROVALS: Approval[] = (approvals as Record<string, string>[]).map((a) => ({
  id: a["ID"],
  title: a["Decision required"],
  gate: a["Gate category"],
  blocks: a["Blocks prototype development?"],
  status: a["ID"] === "AP-20" ? "Go-ahead given in writing for the prototype build (06 Dec 2026). Production still needs SRS sign-off." : "Open – working assumption in use, not approved",
}));

export const ROUTE_COUNT = (routes as string[]).length;
