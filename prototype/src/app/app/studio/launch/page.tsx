"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, CheckCircle2, Circle, Rocket } from "lucide-react";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { studioChecklist } from "@/services/studio";

/** B-08 Launch checklist (FR-BIZ-005/006). Criteria are a working assumption. */
export default function LaunchChecklist() {
  const { tx, L, num } = useI18n();
  return (
    <StudioShell>
      {({ w, offers }) => {
        const list = studioChecklist(w, offers);
        const done = list.filter((x) => x.done).length;
        const ready = done === list.length;
        return (
          <div className="mx-auto max-w-2xl">
            <Card className="overflow-hidden">
              <div className="relative bg-ink-900 px-6 py-8 text-white">
                <motion.div animate={ready ? { y: [0, -6, 0] } : {}} transition={{ repeat: Infinity, duration: 2 }} className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gold-400 text-ink-900"><Rocket className="h-6 w-6" /></motion.div>
                <h1 className="text-[22px] font-semibold">{ready ? tx("You're ready to launch", "আপনি চালুর জন্য প্রস্তুত") : tx("Launch checklist", "চালুর চেকলিস্ট")}</h1>
                <p className="mt-1 text-white/70">{tx(`${done} of ${list.length} complete`, `${num(list.length)}টির মধ্যে ${num(done)}টি সম্পন্ন`)}</p>
                <ProgressBar value={(done / list.length) * 100} tone="gold" className="mt-4" label={tx("Launch readiness", "চালুর প্রস্তুতি")} />
              </div>
              <ol className="divide-y divide-line">
                {list.map((x, i) => (
                  <motion.li key={x.k} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                    <Link href={x.href} className="flex items-center gap-3 px-6 py-4 hover:bg-ink-50/60">{x.done ? <CheckCircle2 className="h-5 w-5 text-success-600" /> : <Circle className="h-5 w-5 text-ink-300" />}<span className={`flex-1 text-[14px] ${x.done ? "text-ink-500 line-through decoration-ink-300" : "font-medium text-ink-900"}`}>{L(x)}</span>{!x.done && <ArrowRight className="h-4 w-4 text-ink-300" />}</Link>
                  </motion.li>
                ))}
              </ol>
              <div className="border-t border-line p-5"><Link href="/app/studio/publish"><Button className="w-full" variant={ready ? "gold" : "secondary"}>{tx("Go to publish", "প্রকাশে যান")}<ArrowRight className="h-4 w-4" /></Button></Link></div>
            </Card>
          </div>
        );
      }}
    </StudioShell>
  );
}
