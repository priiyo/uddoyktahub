"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useHydrated } from "@/hooks/use-session";
import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, Search, ShieldAlert } from "lucide-react";
import { useApp } from "@/store";
import { useI18n, Code } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Card } from "@/components/ui/card";
import { CertificateArt } from "@/components/shared/certificate";
import { SimNotice } from "@/components/ui/demo";
import { latency } from "@/services/core";

function Verify() {
  const { tx } = useI18n();
  const sp = useSearchParams();
  const st = useApp();
  const [code, setCode] = useState(sp.get("code") ?? "");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<"none" | "ok" | "revoked" | "missing">("none");
  const [found, setFound] = useState<string | null>(null);
  async function check(c = code) {
    if (!c.trim()) return;
    setBusy(true);
    await latency(600);
    // Read the live store: on first load the page may still hold the seed snapshot used for hydration.
    const cert = useApp.getState().certificates.find((x) => x.code.toLowerCase() === c.trim().toLowerCase());
    setFound(cert?.id ?? null);
    setRes(!cert ? "missing" : cert.status === "revoked" ? "revoked" : "ok");
    setBusy(false);
  }
  const hydrated = useHydrated();
  useEffect(() => { if (hydrated && sp.get("code")) check(sp.get("code")!); }, [hydrated]); // eslint-disable-line react-hooks/exhaustive-deps
  const cert = st.certificates.find((x) => x.id === found);
  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <h1 className="text-center text-[30px] font-semibold tracking-[-0.03em] text-ink-900">{tx("Verify a certificate", "সনদ যাচাই করুন")}</h1>
      <p className="mt-2 text-center text-ink-500">{tx("Enter the code printed on an UddoyktaHub certificate.", "উদ্যোক্তাহাব সনদে ছাপা কোডটি লিখুন।")}</p>
      <form onSubmit={(e) => { e.preventDefault(); check(); }} className="mx-auto mt-6 flex max-w-md gap-2">
        <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="UH-CRT-0001" aria-label={tx("Certificate code", "সনদ কোড")} leading={<Search className="h-4 w-4" />} />
        <Button type="submit" loading={busy}>{tx("Verify", "যাচাই")}</Button>
      </form>
      <p className="mt-2 text-center text-[12px] text-ink-400">{tx("Try a sample code:", "নমুনা কোড:")} {st.certificates.slice(0, 2).map((c) => <button key={c.id} className="mx-1 font-mono text-brand-700 underline" onClick={() => { setCode(c.code); check(c.code); }}>{<Code v={c.code} />}</button>)}</p>
      <AnimatePresence mode="wait">
        {res !== "none" && (
          <motion.div key={res + found} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-8 space-y-4">
            {res === "ok" && cert && <><Card className="flex items-center gap-3 border-success-600/30 bg-success-50 p-4 text-success-700"><BadgeCheck className="h-6 w-6" /><p className="font-semibold">{tx("Valid certificate", "বৈধ সনদ")}</p></Card><CertificateArt c={cert} big /></>}
            {res === "revoked" && <Card className="flex items-center gap-3 bg-danger-50 p-4 text-danger-700"><ShieldAlert className="h-6 w-6" /><p className="font-semibold">{tx("This certificate has been revoked.", "এই সনদটি বাতিল করা হয়েছে।")}</p></Card>}
            {res === "missing" && <Card className="flex items-center gap-3 bg-warning-50 p-4 text-warning-700"><ShieldAlert className="h-6 w-6" /><p className="font-semibold">{tx("No certificate found with that code.", "এই কোডে কোনো সনদ পাওয়া যায়নি।")}</p></Card>}
          </motion.div>
        )}
      </AnimatePresence>
      <SimNotice className="mt-8">{tx("DEMO: checks certificates stored in this browser's sample data only.", "DEMO: শুধু এই ব্রাউজারের নমুনা ডেটার সনদ যাচাই করে।")}</SimNotice>
    </div>
  );
}

/** P-07 Public certificate verification (FR-LMS-013). */
export default function VerifyCertificatePage() {
  return <Suspense><Verify /></Suspense>;
}
