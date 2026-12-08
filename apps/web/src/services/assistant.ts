import { useApp } from "@/store";
import { apiActive, apiPost, type ApiError } from "@/services/api";
import { audit, latency } from "@/services/core";
import { uid } from "@/lib/utils";

type Bi = { en: string; bn: string };

/** Example questions shown to learners (FR-AI-001: learning explanations and task guidance). */
export const AI_EXAMPLES: (Bi & { key: string })[] = [
  { key: "explain", en: "Explain this lesson in simple words", bn: "এই পাঠটা সহজ ভাষায় বুঝিয়ে দিন" },
  { key: "price", en: "How do I price my first package?", bn: "প্রথম প্যাকেজের দাম কীভাবে ঠিক করব?" },
  { key: "task", en: "What steps should I take for my assignment?", bn: "অ্যাসাইনমেন্টের জন্য কোন ধাপে কাজ করব?" },
  { key: "example", en: "Give me a local example", bn: "একটা স্থানীয় উদাহরণ দিন" },
];

/** DEMO answer bank. No AI model is called; replies are fixed sample text. */
const BANK: Record<string, Bi> = {
  explain: { en: "In simple words: find one clear problem a real customer has, offer one small fix for it, and ask for a small payment to test if people want it. If they pay, improve it. If not, change the offer before spending more.", bn: "সহজ ভাষায়: একজন সত্যিকারের গ্রাহকের একটি স্পষ্ট সমস্যা খুঁজুন, তার একটি ছোট সমাধান দিন, আর মানুষ চায় কিনা বুঝতে অল্প টাকা চেয়ে দেখুন। টাকা দিলে সমাধানটা আরও ভালো করুন। না দিলে বেশি খরচের আগে অফারটা বদলান।" },
  price: { en: "Think of it as cost + your time + a fair margin. Add up materials and delivery, put a value on your hours, then compare with two local sellers. Round to a price buyers recognise, like ৳1,500 instead of ৳1,437.", bn: "এভাবে ভাবুন: খরচ + আপনার সময় + ন্যায্য মুনাফা। কাঁচামাল আর ডেলিভারির খরচ যোগ করুন, নিজের সময়ের একটা মূল্য ধরুন, তারপর দুইজন স্থানীয় বিক্রেতার সঙ্গে মিলিয়ে দেখুন। ৳১,৪৩৭ না লিখে ৳১,৫০০-এর মতো পরিচিত দামে নিন।" },
  task: { en: "Try these steps: 1) Read the task once and underline what must be handed in. 2) Write a rough first version in 20 minutes. 3) Check it against the marking points. 4) Ask your trainer if something is unclear. The work and the final answer stay yours.", bn: "এই ধাপগুলো চেষ্টা করুন: ১) কাজটা একবার পড়ে কী জমা দিতে হবে তা দাগ দিন। ২) ২০ মিনিটে একটা খসড়া লিখুন। ৩) নম্বর দেওয়ার পয়েন্টগুলোর সঙ্গে মিলিয়ে দেখুন। ৪) কিছু অস্পষ্ট হলে প্রশিক্ষককে জিজ্ঞেস করুন। কাজ ও চূড়ান্ত উত্তর আপনারই থাকবে।" },
  example: { en: "A local example: a home tailor in Mymensingh offers a fixed 3-day blouse package with one free fitting. One clear offer, one price, one promise. Customers know exactly what they get.", bn: "একটি স্থানীয় উদাহরণ: ময়মনসিংহের এক গৃহ-দর্জি একটি ফ্রি ফিটিংসহ ৩ দিনের নির্দিষ্ট ব্লাউজ প্যাকেজ দেন। একটা স্পষ্ট অফার, একটা দাম, একটা প্রতিশ্রুতি। গ্রাহক ঠিক জানেন কী পাবেন।" },
  general: { en: "Short answer: start from a real customer's problem, then test a small paid offer before investing more. Try writing down three people you could ask this week.", bn: "সংক্ষেপে: সত্যিকারের গ্রাহকের সমস্যা থেকে শুরু করুন, তারপর বেশি বিনিয়োগের আগে ছোট একটি পেইড অফার পরীক্ষা করুন। এই সপ্তাহে জিজ্ঞেস করতে পারেন এমন তিনজনের নাম লিখুন।" },
};

function pick(q: string) {
  const t = q.toLowerCase();
  for (const ex of AI_EXAMPLES) if (t === ex.en.toLowerCase() || q === ex.bn) return ex.key;
  if (/price|pric|দাম|মূল্য/.test(t)) return "price";
  if (/assign|task|step|অ্যাসাইন|ধাপ|কাজ/.test(t)) return "task";
  if (/example|উদাহরণ/.test(t)) return "example";
  if (/explain|simple|mean|বুঝ|সহজ|মানে/.test(t)) return "explain";
  return "general";
}

/** FR-AI-006: hide long digit runs (phone, NID, account numbers) before the prompt leaves the device or is logged. */
export function redact(q: string) {
  const out = q.replace(/[0-9০-৯][0-9০-৯\s-]{5,}[0-9০-৯]/g, "•••");
  return { text: out, changed: out !== q };
}

export function aiUsedToday(userId: string) {
  const st = useApp.getState();
  const today = new Date().toDateString();
  return st.aiLogs.filter((l) => l.userId === userId && new Date(l.at).toDateString() === today).length;
}

/** SIM-14: ask the learning assistant. Logs feature, template version and a redacted prompt (FR-AI-007). */
export async function askAssistant(userId: string, context: string, question: string, lang: "en" | "bn") {
  if (apiActive()) return askServer(userId, context, question, lang);
  await latency(900);
  const out = BANK[pick(question)][lang];
  const id = uid("ai");
  useApp.getState().add("aiLogs", { id, userId, feature: "learning-assistant", prompt: `[tpl learn-v1] ${context}: ${redact(question).text}`, output: out, at: new Date().toISOString(), accepted: false });
  return { id, out };
}

/** FR-AI-008: route an unsafe or wrong reply to the AI review queue (admin AI governance). */
/**
 * After a real server sign-in the API answers (EP-128): it applies the admin kill switch, the daily quota of the
 * plan, redaction and refusals. Its provider is a DEMO template until the AI provider is chosen (TBD-11).
 */
async function askServer(userId: string, context: string, question: string, lang: "en" | "bn") {
  const feature = pick(question) === "explain" ? "learning_explanation" : "task_guidance";
  let out: string;
  let id = uid("ai");
  try {
    const r = await apiPost<{ id: string; text: string | null; message?: string }>("/ai/drafts", { feature, input: question.slice(0, 2000), locale: lang });
    id = `srv_${r.id}`;
    out = r.text ?? r.message ?? "";
  } catch (e) {
    const err = e as ApiError;
    out = err.status === 503 || err.status === 429 ? err.detail : lang === "bn" ? "সার্ভারে পৌঁছানো যায়নি। একটু পরে আবার চেষ্টা করুন।" : "Could not reach the server. Please try again shortly.";
  }
  useApp.getState().add("aiLogs", { id, userId, feature: "learning-assistant", prompt: `[server ${feature}] ${context}: ${redact(question).text}`, output: out, at: new Date().toISOString(), accepted: false });
  return { id, out };
}

export function reportAi(logId: string, reason: string) {
  if (logId.startsWith("srv_") && apiActive()) void apiPost(`/ai/requests/${logId.slice(4)}/report`, { reason: "other", details: reason.slice(0, 1000) }).catch(() => undefined);
  useApp.getState().patch("aiLogs", logId, { reported: reason });
  audit("ai.reported", "ai", logId, { severity: "notice", detail: reason });
}
