"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Award, Download, Link2, ShieldCheck } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty";
import { StatusBadge } from "@/components/shared/status";
import { CertificateArt } from "@/components/shared/certificate";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import type { Certificate } from "@/data/types";
/** L-06 certificates with reveal, share-link and download (FR-LMS-012/013). */
export default function Certificates() {
  const { tx, L, date } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const [view, setView] = useState<Certificate | null>(null);
  if (!user) return null;
  const mine = st.certificates.filter((c) => c.userId === user.id);
  return (
    <div>
      <PageHeader title={tx("Certificates", "সনদপত্র")} subtitle={tx("Each certificate has a public verification code anyone can check.", "প্রতিটি সনদে একটি পাবলিক যাচাই কোড আছে যা যে কেউ যাচাই করতে পারেন।")} />
      {mine.length === 0 ? <Card><EmptyState kind="growth" title={tx("No certificates yet", "এখনো কোনো সনদ নেই")} body={tx("Complete every lesson in a course to earn one.", "একটি কোর্সের সব পাঠ শেষ করলে সনদ পাবেন।")} /></Card> : (
        <div className="grid gap-5 md:grid-cols-2">
          {mine.map((c, i) => (
            <motion.div key={c.id} initial={{ opacity: 0, y: 16, rotateX: 20 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: i * 0.1, duration: 0.5 }} style={{ perspective: 800 }}>
              <Card className="p-4">
                <button className="block w-full text-left" onClick={() => setView(c)} aria-label={tx("Open certificate", "সনদ খুলুন")}><CertificateArt c={c} /></button>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusBadge status={c.status} />
                  <span className="text-[12.5px] text-ink-500">{L(st.courses.find((x) => x.id === c.courseId)?.title)} · {date(c.issuedAt)}</span>
                  <div className="ml-auto flex gap-1.5">
                    <Button size="xs" variant="secondary" onClick={() => { navigator.clipboard?.writeText(`${location.origin}/verify-certificate?code=${c.code}`); toast.success(tx("Verification link copied", "যাচাই লিংক কপি হয়েছে")); audit("certificate.share", "certificate", c.code); }}><Link2 className="h-3 w-3" />{tx("Share", "শেয়ার")}</Button>
                    <Button size="xs" variant="secondary" onClick={() => setView(c)}><Download className="h-3 w-3" />{tx("Download", "ডাউনলোড")}</Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
      <Dialog open={!!view} onOpenChange={(v) => !v && setView(null)} size="lg" title={tx("Certificate", "সনদ")} footer={<><span className="mr-auto flex items-center gap-1.5 text-[12px] text-ink-500"><ShieldCheck className="h-3.5 w-3.5 text-brand-600" />{tx("Verify at /verify-certificate", "/verify-certificate-এ যাচাই করুন")}</span><Button onClick={() => { audit("certificate.download", "certificate", view!.code); window.print(); }}><Download className="h-4 w-4" />{tx("Print / save as PDF", "প্রিন্ট / PDF সংরক্ষণ")}</Button></>}>
        <AnimatePresence>{view && <motion.div initial={{ scale: 0.9, opacity: 0, rotate: -2 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 18 }}><CertificateArt c={view} big /></motion.div>}</AnimatePresence>
      </Dialog>
      <span className="hidden"><Award /></span>
    </div>
  );
}
