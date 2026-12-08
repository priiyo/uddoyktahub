import { useApp } from "@/store";
import type { IncubationApp } from "@/data/types";
import { INC_SAMPLE, incTotal } from "@/data/incubation";
import { actor, audit, notify, guard } from "@/services/core";
import { toast } from "@/components/ui/toast";
import { isServerId, serverDecideApplication, serverError, serverScoreApplication } from "./server-sync";

const fail = (e: unknown) => { toast.error(serverError(e) ?? "The server refused this change"); };

/** Adds the sample applicants once for saved demos created before they existed. */
export function ensureIncubationSeed() {
  const st = useApp.getState();
  const have = new Set(st.incubation.map((a) => a.id));
  INC_SAMPLE.filter((a) => !have.has(a.id) && st.users.some((u) => u.id === a.userId)).forEach((a) => st.add("incubation", a));
}

export function scoreApplication(id: string, scores: Record<string, number>) {
  guard("incubation.score", { roles: ["INS", "ADM"], entityId: id });
  if (isServerId(id)) return void serverScoreApplication(id, scores).catch(fail);
  const st = useApp.getState();
  const a = st.incubation.find((x) => x.id === id);
  if (!a) return;
  const t = incTotal(scores);
  st.patch("incubation", id, { scores, history: [...(a.history ?? []), { at: new Date().toISOString(), by: actor().id, status: "scored", note: t !== undefined ? `Total ${t}/100` : "Partial" }] });
  audit("incubation.score", "incubation", id, { detail: `Scores ${JSON.stringify(scores)}${t !== undefined ? `, total ${t}` : ""}` });
}

const MSG: Record<"shortlisted" | "accepted" | "rejected", { en: string; bn: string }> = {
  shortlisted: { en: "You're shortlisted", bn: "আপনি শর্টলিস্টে আছেন" },
  accepted: { en: "You're accepted", bn: "আপনি গৃহীত হয়েছেন" },
  rejected: { en: "Not selected this round", bn: "এই দফায় নির্বাচিত হননি" },
};

export function decideApplication(id: string, status: "shortlisted" | "accepted" | "rejected", note: string, scores: Record<string, number> = {}) {
  guard("incubation.decide", { roles: ["INS", "ADM"], entityId: id });
  if (isServerId(id)) return void serverDecideApplication(id, scores, status, note).catch(fail);
  const st = useApp.getState();
  const a = st.incubation.find((x) => x.id === id) as IncubationApp | undefined;
  if (!a) return;
  const now = new Date().toISOString();
  const by = actor().id;
  st.patch("incubation", id, { status, reviewNote: note, decidedAt: now, decidedBy: by, history: [...(a.history ?? []), { at: now, by, status, note }] });
  notify(a.userId, { en: `${MSG[status].en}: ${a.programme.en}`, bn: `${MSG[status].bn}: ${a.programme.bn}` }, { en: note || "See your incubation page for details.", bn: note || "বিস্তারিত ইনকিউবেশন পাতায় দেখুন।" }, "system", "/app/incubation");
  audit(`incubation.${status}`, "incubation", id, { detail: `${status}${note ? `: ${note}` : ""}`, severity: status === "rejected" ? "notice" : "info" });
}
