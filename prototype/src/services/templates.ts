import { useApp } from "@/store";
import { TEMPLATES } from "@/data/templates";
import { actor, audit } from "./core";

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

/** Current text of a template (admin edit if any, else default), filled with vars. */
export function renderTemplate(id: string, vars: Record<string, string | number>, lang: "en" | "bn" = "en") {
  const def = TEMPLATES.find((t) => t.id === id);
  const ed = useApp.getState().config.templates?.[id];
  const body = ed ? ed[lang] : def ? def[lang] : "";
  const subject = ed?.subject ?? def?.subject ?? "";
  return { body: fill(body, vars), subject: fill(subject, vars) };
}

export function saveTemplate(id: string, t: { en: string; bn: string; subject?: string }) {
  const s = useApp.getState();
  const prev = s.config.templates?.[id];
  s.setDb({ config: { ...s.config, templates: { ...(s.config.templates ?? {}), [id]: { ...t, v: (prev?.v ?? 1) + 1, at: new Date().toISOString(), by: actor().id } } } });
  audit("template.update", "template", id, { detail: `v${(prev?.v ?? 1) + 1}` });
}

export function resetTemplate(id: string) {
  const s = useApp.getState();
  const next = { ...(s.config.templates ?? {}) };
  delete next[id];
  s.setDb({ config: { ...s.config, templates: next } });
  audit("template.reset", "template", id);
}
