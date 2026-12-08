"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FileCheck2, ShieldCheck, UploadCloud } from "lucide-react";
import { useI18n } from "@/i18n";
import { useApp } from "@/store";
import { cn } from "@/lib/utils";

export type DroppedFile = { name: string; size: string };

/**
 * Simulated upload + malware scan (SIM-15). The file never leaves the browser; only its name and size are kept.
 * Enforces the configured size limit and an allow-list of types.
 */
export function FileDrop({ onDone, accept = ".pdf,.jpg,.jpeg,.png,.docx,.xlsx", label, compact }: { onDone: (f: DroppedFile) => void; accept?: string; label?: string; compact?: boolean }) {
  const { tx, num } = useI18n();
  const max = useApp((s) => s.config.maxUploadMb);
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [phase, setPhase] = useState<"idle" | "upload" | "scan" | "done">("idle");
  const [pct, setPct] = useState(0);
  const [err, setErr] = useState("");
  const [fname, setFname] = useState("");

  function handle(file: File | undefined) {
    if (!file) return;
    setErr("");
    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    if (!accept.split(",").includes(ext)) return setErr(tx(`File type ${ext} is not allowed.`, `${ext} ধরনের ফাইল অনুমোদিত নয়।`));
    if (file.size > max * 1024 * 1024) return setErr(tx(`File is larger than ${max} MB.`, `ফাইলটি ${num(max)} এমবির বেশি।`));
    setFname(file.name);
    setPhase("upload");
    setPct(0);
    let p = 0;
    const iv = setInterval(() => {
      p += 12 + Math.random() * 18;
      if (p >= 100) {
        clearInterval(iv);
        setPct(100);
        setPhase("scan");
        setTimeout(() => {
          setPhase("done");
          onDone({ name: file.name, size: file.size > 1e6 ? `${(file.size / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1e3))} KB` });
          setTimeout(() => setPhase("idle"), 1400);
        }, 900);
      } else setPct(p);
    }, 140);
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && ref.current?.click()}
        onClick={() => phase === "idle" && ref.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files[0]); }}
        className={cn("relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border-2 border-dashed text-center transition-colors", compact ? "px-4 py-4" : "px-6 py-8", over ? "border-brand-500 bg-brand-50" : "border-line-strong bg-ink-50/40 hover:border-brand-300 hover:bg-brand-50/40")}
      >
        <input ref={ref} type="file" accept={accept} className="sr-only" onChange={(e) => { handle(e.target.files?.[0]); e.target.value = ""; }} aria-label={label ?? tx("Upload file", "ফাইল আপলোড")} />
        <AnimatePresence mode="wait">
          {phase === "idle" && (
            <motion.div key="i" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center">
              <motion.span animate={over ? { y: -4 } : { y: 0 }}><UploadCloud className="h-7 w-7 text-brand-500" /></motion.span>
              <p className="mt-2 text-[13.5px] font-medium text-ink-800">{label ?? tx("Drop a file or click to upload", "ফাইল ছেড়ে দিন বা ক্লিক করে আপলোড করুন")}</p>
              <p className="mt-0.5 text-[12px] text-ink-500">{accept.replaceAll(",", " ")} · {tx(`max ${max} MB`, `সর্বোচ্চ ${num(max)} এমবি`)}</p>
            </motion.div>
          )}
          {(phase === "upload" || phase === "scan") && (
            <motion.div key="u" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full max-w-xs">
              <p className="truncate text-[13px] font-medium text-ink-800">{fname}</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100"><motion.div className="h-full bg-brand-500" animate={{ width: `${pct}%` }} /></div>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-[12px] text-ink-500">
                {phase === "scan" ? <><ShieldCheck className="h-3.5 w-3.5 animate-pulse text-brand-600" />{tx("Scanning for malware (DEMO)…", "ম্যালওয়্যার স্ক্যান হচ্ছে (ডেমো)…")}</> : tx(`Uploading… ${Math.round(pct)}%`, `আপলোড হচ্ছে… ${num(Math.round(pct))}%`)}
              </p>
            </motion.div>
          )}
          {phase === "done" && (
            <motion.div key="d" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center text-success-600">
              <FileCheck2 className="h-7 w-7" />
              <p className="mt-2 text-[13px] font-medium">{tx("Uploaded · scan clean", "আপলোড সম্পন্ন · স্ক্যান নিরাপদ")}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {err && <p className="mt-1.5 text-[12.5px] text-danger-600" role="alert">{err}</p>}
    </div>
  );
}
