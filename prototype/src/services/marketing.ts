import { useApp } from "@/store";
import { uid } from "@/lib/utils";
import type { Campaign, Lead } from "@/data/types";
import { audit, latency, nextCode, notify, outbox } from "@/services/core";

/** Campaigns, leads and events have no FR (App F D17 only): UI-only proposal, status C. Nothing is ever sent. */
export function createCampaign(c: Pick<Campaign, "name" | "channel" | "audience" | "startAt">) {
  const id = uid("cp");
  useApp.getState().add("campaigns", { id, ...c, status: "draft", sent: 0, opened: 0, converted: 0 });
  audit("campaign.create", "campaign", id, { detail: c.name });
  return id;
}

export function setCampaignStatus(id: string, status: Campaign["status"]) {
  const st = useApp.getState();
  const c = st.campaigns.find((x) => x.id === id);
  if (!c) return;
  if (status === "running" || status === "completed") {
    // Simulated reach so the dashboard has something to show. Clearly DEMO.
    const sent = c.sent || 400 + Math.round(Math.random() * 1200);
    const opened = c.channel === "sms" ? 0 : Math.round(sent * (0.35 + Math.random() * 0.2));
    const converted = Math.round(sent * (0.02 + Math.random() * 0.04));
    st.patch("campaigns", id, { status, sent, opened, converted });
    outbox(c.channel === "sms" ? "sms" : "email", c.audience, "campaign", c.name, `Campaign "${c.name}" queued to ${sent} recipients`);
  } else st.patch("campaigns", id, { status });
  audit(`campaign.${status}`, "campaign", id, { severity: "notice", detail: c.name });
}

export async function submitLead(l: Omit<Lead, "id" | "code" | "status" | "createdAt">) {
  await latency();
  const st = useApp.getState();
  const code = nextCode("LD-2026", st.leads);
  const id = uid("ld");
  st.add("leads", { ...l, id, code, status: "new", createdAt: new Date().toISOString() });
  outbox("email", l.email, "lead.ack", "We received your message", `Thanks ${l.name}, reference ${code}. We reply within 2 working days.`);
  st.users.filter((u) => st.memberships.some((m) => m.userId === u.id && m.roles.includes("ADM"))).forEach((u) =>
    notify(u.id, { en: `New enquiry ${code}`, bn: `নতুন জিজ্ঞাসা ${code}` }, { en: `${l.name}: ${l.topic}`, bn: `${l.name}: ${l.topic}` }, "system", "/app/admin/marketing"),
  );
  return code;
}

export function setLeadStatus(id: string, status: Lead["status"]) {
  useApp.getState().patch("leads", id, { status });
  audit("lead.status", "lead", id, { detail: status });
}
