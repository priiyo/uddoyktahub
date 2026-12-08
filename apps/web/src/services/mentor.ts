import { useApp } from "@/store";
import { renderTemplate } from "@/services/templates";
import { audit, guard, latency, notify, outbox } from "./core";
import { daysFromNow, uid } from "@/lib/utils";
import { isServerId, serverRequestSession, serverSessionAction } from "./server-sync";

/** Mentorship is an appendix-only feature (no SRS FR). Working assumption AP-05: request → accept/decline → complete with notes. */
export async function requestSession(mentorId: string, menteeId: string, topic: string, message: string, slot: string) {
  if (isServerId(mentorId)) return serverRequestSession(mentorId, topic, message, slot);
  await latency(500);
  const st = useApp.getState();
  const m = st.mentors.find((x) => x.id === mentorId)!;
  const r = { id: uid("mr"), mentorId, menteeId, topic, message, slot, status: "requested" as const, createdAt: new Date().toISOString() };
  st.add("mentorRequests", r);
  audit("mentor.request", "mentor_request", r.id);
  notify(m.userId, { en: "New mentoring request", bn: "নতুন মেন্টরিং অনুরোধ" }, { en: topic, bn: topic }, "mentor", "/app/mentoring/sessions");
  return r;
}

export function respondSession(id: string, accept: boolean) {
  if (isServerId(id)) return void serverSessionAction(id, accept ? "confirm" : "decline");
  const st = useApp.getState();
  const r = st.mentorRequests.find((x) => x.id === id)!;
  guard("mentor.respond", { ownerIds: [st.mentors.find((m) => m.id === r.mentorId)?.userId], entityId: id });
  st.patch("mentorRequests", id, { status: accept ? "accepted" : "declined" });
  audit(accept ? "mentor.accept" : "mentor.decline", "mentor_request", id);
  const mentee = st.users.find((u) => u.id === r.menteeId)!;
  notify(r.menteeId, accept ? { en: "Mentor session confirmed", bn: "মেন্টর সেশন নিশ্চিত" } : { en: "Mentor couldn't take this session", bn: "মেন্টর এই সেশন নিতে পারছেন না" }, { en: r.topic, bn: r.topic }, "mentor", "/app/mentors");
  if (accept) outbox("sms", mentee.phone, "mentor_confirmed", "", renderTemplate("mentor_confirmed", { topic: r.topic }).body);
}

export function completeSession(id: string, notes: string, followUp?: string) {
  if (isServerId(id)) return void serverSessionAction(id, "complete", [notes, followUp && `Follow-up: ${followUp}`].filter(Boolean).join("\n"));
  const st = useApp.getState();
  const r = st.mentorRequests.find((x) => x.id === id)!;
  guard("mentor.complete", { ownerIds: [st.mentors.find((m) => m.id === r.mentorId)?.userId], entityId: id });
  st.patch("mentorRequests", id, { status: "completed", notes });
  if (followUp) st.add("tasks", { id: uid("tk"), userId: r.menteeId, title: { en: followUp, bn: followUp }, due: daysFromNow(14), done: false, source: "mentor" });
  audit("mentor.complete", "mentor_request", id);
  notify(r.menteeId, { en: "Session notes shared", bn: "সেশন নোট শেয়ার করা হয়েছে" }, { en: notes.slice(0, 80), bn: notes.slice(0, 80) }, "mentor", "/app/start");
  const m = st.mentors.find((x) => x.id === r.mentorId);
  if (m) st.patch("mentors", m.id, { sessions: m.sessions + 1 });
}
