"use client";
import { useRef, useState } from "react";
import { motion } from "motion/react";
import { CalendarClock, Link2, Play, RefreshCw, Trash2, UploadCloud, Video } from "lucide-react";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { Cover } from "@/components/shared/cards";
import { PROVIDERS } from "@/services/live";
import type { LessonLive, LessonVideo } from "@/data/types";

export const fmtDur = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** Read duration and a small poster frame from a local video file. Nothing is uploaded (DEMO). */
function readVideo(file: File): Promise<{ seconds: number; thumb?: string }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata"; v.muted = true; v.playsInline = true; v.src = url;
    const done = (r: { seconds: number; thumb?: string }) => { clearTimeout(t); URL.revokeObjectURL(url); resolve(r); };
    const guess = () => Math.max(60, Math.round(file.size / 250000)); // rough guess when the browser can't read it
    const t = setTimeout(() => done({ seconds: guess() }), 5000);
    v.onloadedmetadata = () => { v.currentTime = Math.min(2, (v.duration || 4) / 3); };
    v.onseeked = () => {
      try {
        const c = document.createElement("canvas"); c.width = 320; c.height = 180;
        const ctx = c.getContext("2d")!;
        const r = Math.max(320 / v.videoWidth, 180 / v.videoHeight);
        ctx.drawImage(v, (320 - v.videoWidth * r) / 2, (180 - v.videoHeight * r) / 2, v.videoWidth * r, v.videoHeight * r);
        done({ seconds: Math.round(v.duration) || guess(), thumb: c.toDataURL("image/jpeg", 0.7) });
      } catch { done({ seconds: Math.round(v.duration) || guess() }); }
    };
    v.onerror = () => done({ seconds: guess() });
  });
}

const ytId = (u: string) => u.match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/)?.[1];
const linkKind = (u: string) => (ytId(u) ? "YouTube" : /vimeo\.com/.test(u) ? "Vimeo" : /drive\.google/.test(u) ? "Google Drive" : "Link");

/** Video lesson source: upload a file (simulated) or paste a link. Shows progress, poster frame and length. */
export function VideoPicker({ value, onChange, disabled, hue = 160 }: { value?: LessonVideo; onChange: (v: LessonVideo | undefined) => void; disabled?: boolean; hue?: number }) {
  const { tx } = useI18n();
  const [tab, setTab] = useState<"upload" | "link">("upload");
  const [prog, setProg] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [mins, setMins] = useState(10);
  const input = useRef<HTMLInputElement>(null);

  async function pick(f: File) {
    setName(f.name); setProg(0);
    const meta = readVideo(f);
    for (let p = 0; p <= 100; p += 4) { setProg(p); await new Promise((r) => setTimeout(r, 45)); }
    const m = await meta;
    setProg(null);
    onChange({ source: "upload", name: f.name, seconds: m.seconds, thumb: m.thumb });
  }

  if (value) {
    const yt = value.url ? ytId(value.url) : undefined;
    const thumb = value.thumb ?? (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : undefined);
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-2.5">
        <div className="relative h-[68px] w-[120px] shrink-0 overflow-hidden rounded-lg">
          <Cover hue={hue} src={thumb} className="h-full w-full" />
          <span className="absolute inset-0 flex items-center justify-center"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-night-900"><Play className="ml-0.5 h-3.5 w-3.5" /></span></span>
          <span className="absolute right-1 bottom-1 rounded bg-night-900/85 px-1 text-[10.5px] font-semibold text-white tabular">{fmtDur(value.seconds)}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-ink-900">{value.name}</p>
          <p className="text-[11.5px] text-ink-500">{value.source === "upload" ? tx("Uploaded file", "আপলোড করা ফাইল") : linkKind(value.url ?? "")} · {fmtDur(value.seconds)} · <span className="font-semibold text-gold-700">DEMO</span></p>
        </div>
        {!disabled && <div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => onChange(undefined)}><RefreshCw className="h-3.5 w-3.5" />{tx("Replace", "বদলান")}</Button><Button size="icon-sm" variant="danger-ghost" aria-label={tx("Remove video", "ভিডিও সরান")} onClick={() => onChange(undefined)}><Trash2 className="h-3.5 w-3.5" /></Button></div>}
      </div>
    );
  }
  if (disabled) return <p className="rounded-xl border border-dashed border-line px-3 py-3 text-[12.5px] text-ink-500">{tx("No video added yet.", "এখনো ভিডিও যোগ হয়নি।")}</p>;
  return (
    <div className="rounded-xl border border-line bg-surface p-3">
      <div className="mb-3 inline-flex rounded-lg bg-ink-50 p-0.5 text-[12.5px]">
        {([["upload", tx("Upload video", "ভিডিও আপলোড"), UploadCloud], ["link", tx("Paste a link", "লিংক দিন"), Link2]] as const).map(([k, l, I]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium ${tab === k ? "bg-surface text-ink-900 shadow-sm" : "text-ink-500"}`}><I className="h-3.5 w-3.5" />{l}</button>
        ))}
      </div>
      {tab === "upload" ? (
        prog !== null ? (
          <div className="rounded-lg bg-ink-50 px-4 py-4">
            <div className="flex items-center justify-between text-[12.5px]"><span className="truncate font-medium text-ink-800">{name}</span><span className="text-ink-500 tabular">{prog < 100 ? tx(`Uploading ${prog}%`, `আপলোড ${prog}%`) : tx("Processing…", "প্রসেস হচ্ছে…")}</span></div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100"><motion.div className="h-full rounded-full bg-brand-600" animate={{ width: `${prog}%` }} transition={{ ease: "linear", duration: 0.05 }} /></div>
          </div>
        ) : (
          <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) pick(f); }} className="flex w-full flex-col items-center gap-1.5 rounded-lg border-2 border-dashed border-line px-4 py-6 text-center transition-colors hover:border-brand-600/40 hover:bg-brand-50/40">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Video className="h-5 w-5" /></span>
            <span className="text-[13px] font-medium text-ink-900">{tx("Drop a video or click to choose", "ভিডিও টেনে আনুন বা ক্লিক করে বাছুন")}</span>
            <span className="text-[11.5px] text-ink-500">{tx("MP4 or MOV. DEMO: the file stays on your computer; only its name, length and a preview frame are kept.", "MP4 বা MOV। ডেমো: ফাইল আপনার কম্পিউটারেই থাকে; শুধু নাম, দৈর্ঘ্য ও একটি প্রিভিউ রাখা হয়।")}</span>
            <input ref={input} type="file" accept="video/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) pick(f); e.target.value = ""; }} />
          </button>
        )
      ) : (
        <div className="grid gap-2 sm:grid-cols-[1fr_110px_auto] sm:items-end">
          <Field label={tx("Video link", "ভিডিও লিংক")}><Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://youtube.com/watch?v=…" /></Field>
          <Field label={tx("Minutes", "মিনিট")}><Input inputMode="numeric" value={mins} onChange={(e) => setMins(Number(e.target.value) || 0)} /></Field>
          <Button disabled={!/^https?:\/\/\S+\.\S+/.test(url) || mins < 1} onClick={() => onChange({ source: "link", name: `${linkKind(url)} video`, url, seconds: mins * 60 })}>{tx("Add", "যোগ")}</Button>
        </div>
      )}
    </div>
  );
}

/** Live lesson schedule: date and time, length, meeting provider and link. */
export function LiveEditor({ value, onChange, disabled }: { value?: LessonLive; onChange: (v: LessonLive) => void; disabled?: boolean }) {
  const { tx } = useI18n();
  const v: LessonLive = value ?? { at: new Date(Date.now() + 86400000).toISOString(), minutes: 60, provider: "meet", link: "", status: "scheduled" };
  const local = (iso: string) => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
  const set = (p: Partial<LessonLive>) => onChange({ ...v, ...p });
  const badLink = v.link && !/^https:\/\/\S+\.\S+/.test(v.link);
  return (
    <div className="grid gap-3 rounded-xl border border-line bg-surface p-3 sm:grid-cols-2">
      <Field label={tx("Date and time", "তারিখ ও সময়")}><Input type="datetime-local" disabled={disabled} value={local(v.at)} onChange={(e) => e.target.value && set({ at: new Date(e.target.value).toISOString() })} leading={<CalendarClock className="h-4 w-4" />} /></Field>
      <div className="grid grid-cols-[1fr_1.4fr] gap-3">
        <Field label={tx("Minutes", "মিনিট")}><Input disabled={disabled} inputMode="numeric" value={v.minutes} onChange={(e) => set({ minutes: Number(e.target.value) || 0 })} /></Field>
        <Field label={tx("Platform", "প্ল্যাটফর্ম")}><Select disabled={disabled} value={v.provider} onChange={(e) => set({ provider: e.target.value as LessonLive["provider"] })}>{Object.entries(PROVIDERS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
      </div>
      <Field className="sm:col-span-2" label={tx("Meeting link", "মিটিং লিংক")} error={badLink ? tx("Use a full https:// link", "পূর্ণ https:// লিংক দিন") : undefined}
        hint={!disabled && <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => set({ link: v.provider === "zoom" ? "https://zoom.us/j/0000000000" : v.provider === "jitsi" ? `https://meet.jit.si/uddoyktahub-${Date.now().toString(36)}` : `https://meet.google.com/demo-${Date.now().toString(36).slice(-6)}` })}>{tx("Use a demo link", "ডেমো লিংক দিন")}</button>}>
        <Input disabled={disabled} value={v.link} onChange={(e) => set({ link: e.target.value })} placeholder="https://meet.google.com/…" leading={<Link2 className="h-4 w-4" />} />
      </Field>
    </div>
  );
}
