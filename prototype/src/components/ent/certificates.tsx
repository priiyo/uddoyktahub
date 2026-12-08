"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { Award, Check, Copy, Download, FileText, Lock, Search, ShieldCheck } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/shared/status";
import { CertificateArt } from "@/components/shared/certificate";
import { downloadCertificatePng, printCertificatePdf } from "@/components/shared/certificate-export";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { coursePct, lessonsOf, resumeLesson } from "@/services/academy";
import type { Certificate } from "@/data/types";
import { EASE, EntHero, Panel, Ring, ghostOnDark } from "./kit";

/** Certificate that tilts toward the pointer, with a light sheen. */
function Tilt({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [6, -6]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(mx, [0, 1], [-8, 8]), { stiffness: 200, damping: 20 });
  const sheen = useTransform(mx, [0, 1], ["-30%", "130%"]);
  return (
    <div style={{ perspective: 900 }}>
      <motion.button
        ref={ref}
        type="button"
        aria-label={label}
        onClick={onClick}
        onPointerMove={(e) => { if (reduce || !ref.current) return; const b = ref.current.getBoundingClientRect(); mx.set((e.clientX - b.left) / b.width); my.set((e.clientY - b.top) / b.height); }}
        onPointerLeave={() => { mx.set(0.5); my.set(0.5); }}
        style={reduce ? undefined : { rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        className="relative block w-full overflow-hidden rounded-lg text-left"
      >
        {children}
        {!reduce && <motion.span aria-hidden style={{ left: sheen }} className="pointer-events-none absolute top-0 h-full w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent" />}
      </motion.button>
    </div>
  );
}

/** L-06 certificates with reveal, share link and download (FR-LMS-012/013). */
export function Certificates() {
  const { tx, L, date, num } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const reduce = useReducedMotion();
  const [view, setView] = useState<Certificate | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [busy, setBusy] = useState<"png" | "pdf" | null>(null);
  const artRef = useRef<SVGSVGElement>(null);
  if (!user) return null;
  const save = async (kind: "png" | "pdf") => {
    if (!view || !artRef.current) return;
    setBusy(kind);
    try {
      if (kind === "png") await downloadCertificatePng(artRef.current, view.code);
      else await printCertificatePdf(artRef.current, view.code);
      audit("certificate.download", "certificate", view.code, { detail: kind });
      if (kind === "png") toast.success(tx("Certificate downloaded", "সনদ ডাউনলোড হয়েছে"));
    } catch {
      toast.error(tx("Could not prepare the file. Allow pop-ups and try again.", "ফাইল তৈরি করা যায়নি। পপ-আপ চালু করে আবার চেষ্টা করুন।"));
    } finally {
      setBusy(null);
    }
  };
  const mine = st.certificates.filter((c) => c.userId === user.id);
  const valid = mine.filter((c) => c.status === "valid");
  const onTheWay = st.enrollments.filter((e) => e.userId === user.id && e.status === "active").map((e) => ({ e, c: st.courses.find((x) => x.id === e.courseId)! })).filter(({ c }) => !mine.some((m) => m.courseId === c.id));
  const share = (c: Certificate) => {
    navigator.clipboard?.writeText(`${location.origin}/verify-certificate?code=${c.code}`);
    setCopied(c.id);
    setTimeout(() => setCopied(null), 1500);
    toast.success(tx("Verification link copied", "যাচাই লিংক কপি হয়েছে"));
    audit("certificate.share", "certificate", c.code);
  };

  return (
    <div>
      <EntHero
        eyebrow={tx("Learn", "শিখুন")}
        title={tx("Certificates", "সনদপত্র")}
        sub={tx("Every certificate carries a code that anyone, such as a buyer or an employer, can check online.", "প্রতিটি সনদে একটি কোড থাকে যা ক্রেতা বা নিয়োগকর্তা যে কেউ অনলাইনে যাচাই করতে পারেন।")}
        actions={<Link href="/verify-certificate"><Button variant="ghost" className={ghostOnDark}><Search className="h-4 w-4" />{tx("Check a certificate", "সনদ যাচাই করুন")}</Button></Link>}
        art={
          <div className="flex items-center justify-center gap-5 lg:justify-end">
            <div className={reduce ? "" : "card-bob"}>
              <div className="relative w-[170px] rotate-[-4deg] rounded-xl border-[4px] border-double border-[#e8c77a] bg-[#fffdf7] px-4 py-5 text-center text-ink-900 shadow-[0_30px_50px_-20px_rgba(0,0,0,0.6)]">
                <Award className="mx-auto h-6 w-6 text-[#c27a12]" />
                <p className="mt-2 text-[8.5px] font-semibold tracking-[0.18em] text-[#c27a12] uppercase">{tx("Completion", "সমাপনী")}</p>
                <div className="mx-auto mt-2 h-1.5 w-20 rounded-full bg-ink-200" />
                <div className="mx-auto mt-1.5 h-1 w-14 rounded-full bg-ink-100" />
                <span className="absolute -right-3 -bottom-3 flex h-9 w-9 items-center justify-center rounded-full bg-lime-300 text-night-900 shadow-lg"><ShieldCheck className="h-5 w-5" /></span>
              </div>
            </div>
            <div className="text-left">
              <p className="text-[40px] leading-none font-semibold text-lime-300 tabular">{num(valid.length)}</p>
              <p className="mt-1 text-[12.5px] text-white/60">{tx("earned so far", "এ পর্যন্ত অর্জিত")}</p>
            </div>
          </div>
        }
      />

      {(mine.length > 0 || onTheWay.length > 0) && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {mine.map((c, i) => (
            <motion.div key={c.id} initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1, duration: 0.6, ease: EASE }} className="min-w-0 rounded-[20px] border border-black/[0.06] bg-surface p-4">
              <Tilt onClick={() => setView(c)} label={tx("Open certificate", "সনদ খুলুন")}><CertificateArt c={c} /></Tilt>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <StatusBadge status={c.status} />
                <span className="min-w-0 truncate text-[12.5px] text-ink-500">{L(st.courses.find((x) => x.id === c.courseId)?.title)} · {date(c.issuedAt)}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => share(c)} className="inline-flex items-center gap-1.5 rounded-full bg-ink-50 px-3 py-1.5 font-mono text-[12px] text-ink-700 transition hover:bg-ink-100">
                  <AnimatePresence mode="wait" initial={false}>{copied === c.id ? <motion.span key="ok" initial={{ scale: 0 }} animate={{ scale: 1 }}><Check className="h-3.5 w-3.5 text-success-600" /></motion.span> : <motion.span key="cp" initial={{ scale: 0 }} animate={{ scale: 1 }}><Copy className="h-3.5 w-3.5" /></motion.span>}</AnimatePresence>
                  {c.code}
                </button>
                <Link href={`/verify-certificate?code=${c.code}`} className="text-[12.5px] font-semibold text-brand-700 hover:underline">{tx("Verify", "যাচাই")}</Link>
                <Button size="xs" variant="secondary" className="ml-auto" onClick={() => setView(c)}><Download className="h-3 w-3" />{tx("Download", "ডাউনলোড")}</Button>
              </div>
            </motion.div>
          ))}
          {onTheWay[0] && (mine.length % 2 === 1 || mine.length === 0) && (() => {
            const { e, c } = onTheWay[0];
            const pct = coursePct(c, e.completedLessons);
            return (
              <motion.div initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6, ease: EASE }} className="relative flex min-w-0 flex-col items-center justify-center overflow-hidden rounded-[20px] border border-dashed border-[#e8c77a] bg-[#fffdf7] p-6 text-center">
                <div className="pointer-events-none absolute inset-6 rounded-lg border-[5px] border-double border-[#e8c77a]/40" aria-hidden />
                <Ring value={pct} size={88} stroke={7} color="#c27a12" track="#f3e6c6"><Lock className="h-6 w-6 text-[#c27a12]" /></Ring>
                <p className="mt-4 text-[11px] font-semibold tracking-[0.18em] text-[#c27a12] uppercase">{tx("Your next certificate", "আপনার পরের সনদ")}</p>
                <p className="mt-1.5 max-w-[280px] text-[16px] font-semibold text-ink-900">{L(c.title)}</p>
                <p className="mt-1 text-[12.5px] text-ink-500">{tx(`${pct}% there`, `${num(pct)}% পথ পেরিয়েছেন`)}</p>
                <Link href={`/app/learn/${c.id}/${(resumeLesson(c, e.completedLessons)).id}`} className="relative mt-4"><Button size="sm">{tx("Keep going", "এগিয়ে যান")}</Button></Link>
              </motion.div>
            );
          })()}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Panel icon="truck" tone="#1d7340" title={tx("On the way", "পথে আছে")} sub={tx("Finish every lesson to unlock the certificate.", "সব পাঠ শেষ করলে সনদ খুলবে।")}>
          <ul className="space-y-3">
            {onTheWay.map(({ e, c }, i) => {
              const pct = coursePct(c, e.completedLessons);
              const left = lessonsOf(c).length - e.completedLessons.length;
              return (
                <motion.li key={e.id} initial={reduce ? false : { opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="flex items-center gap-4 rounded-2xl border border-dashed border-line-strong p-3">
                  <Ring value={pct} size={52} stroke={5} color="#c27a12"><Lock className="h-4 w-4 text-ink-400" /></Ring>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[14px] font-semibold text-ink-900">{L(c.title)}</p>
                    <p className="text-[12.5px] text-ink-500">{tx(`${left} lessons to go · ${pct}% done`, `আর ${num(left)}টি পাঠ · ${num(pct)}% সম্পন্ন`)}</p>
                  </div>
                  <Link href={`/app/learn/${c.id}/${(resumeLesson(c, e.completedLessons)).id}`}><Button size="sm" variant="secondary">{tx("Continue", "চালিয়ে যান")}</Button></Link>
                </motion.li>
              );
            })}
            {onTheWay.length === 0 && <li className="text-[13px] text-ink-500">{tx("No course in progress.", "কোনো কোর্স চলছে না।")} <Link href="/programmes" className="font-semibold text-brand-700">{tx("Find one", "কোর্স খুঁজুন")}</Link></li>}
          </ul>
        </Panel>
        <Panel delay={0.06} icon="shield" tone="#0f5c4d" title={tx("How checking works", "যাচাই কীভাবে হয়")}>
          <ol className="space-y-3">
            {[
              tx("Each certificate has its own code, like UH-CRT-2026-0412.", "প্রতিটি সনদের নিজস্ব কোড থাকে, যেমন UH-CRT-2026-0412।"),
              tx("Share the link or code with a buyer or employer.", "ক্রেতা বা নিয়োগকর্তাকে লিংক বা কোড দিন।"),
              tx("They open the check page and see if it is valid or revoked.", "তাঁরা যাচাই পাতায় দেখেন সনদটি বৈধ নাকি বাতিল।"),
            ].map((t, i) => (
              <li key={i} className="flex gap-3 text-[13px] text-ink-700"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-night-900 text-[11px] font-semibold text-lime-300">{num(i + 1)}</span>{t}</li>
            ))}
          </ol>
          <p className="mt-4 text-[11.5px] text-ink-400">{tx("DEMO certificates are sample records, not real credentials.", "ডেমো সনদগুলো নমুনা রেকর্ড, আসল সনদ নয়।")}</p>
        </Panel>
      </div>

      <Dialog open={!!view} onOpenChange={(v) => !v && setView(null)} size="xl" title={tx("Certificate", "সনদ")} footer={<><span className="mr-auto flex min-w-0 items-center gap-1.5 text-[12px] text-ink-500"><ShieldCheck className="h-3.5 w-3.5 shrink-0 text-brand-600" />{tx("Anyone can check it at /verify-certificate", "/verify-certificate-এ যে কেউ যাচাই করতে পারেন")}</span><Button variant="secondary" loading={busy === "pdf"} disabled={!!busy} onClick={() => save("pdf")}><FileText className="h-4 w-4" />PDF</Button><Button loading={busy === "png"} disabled={!!busy} onClick={() => save("png")}><Download className="h-4 w-4" />{tx("Download PNG", "PNG ডাউনলোড")}</Button></>}>
        <AnimatePresence>{view && <motion.div initial={{ scale: 0.9, opacity: 0, rotate: -2 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 18 }}><CertificateArt ref={artRef} c={view} big /></motion.div>}</AnimatePresence>
      </Dialog>
    </div>
  );
}
