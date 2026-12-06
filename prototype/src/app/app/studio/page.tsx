"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Circle, Plus } from "lucide-react";
import { useI18n } from "@/i18n";
import { StudioShell } from "@/components/studio/shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProgressRing } from "@/components/ui/progress";
import { StatusBadge } from "@/components/shared/status";
import { Stagger, StaggerItem } from "@/components/shared/motion";
import { createOffer, studioChecklist } from "@/services/studio";

/** B-01 Studio overview / setup (FR-BIZ-001). */
export default function StudioHome() {
  const { tx, L, num, bdt, rel } = useI18n();
  const router = useRouter();
  return (
    <StudioShell>
      {({ w, offers }) => {
        const list = studioChecklist(w, offers);
        const done = list.filter((x) => x.done).length;
        const pct = Math.round((done / list.length) * 100);
        return (
          <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="space-y-5">
              <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
                <ProgressRing value={pct} size={96} stroke={9}><span className="text-[20px] font-semibold tabular">{num(pct)}%</span></ProgressRing>
                <div className="flex-1"><p className="text-[17px] font-semibold text-ink-900">{pct === 100 ? tx("Ready to publish", "প্রকাশের জন্য প্রস্তুত") : tx("Keep building", "গড়ে তুলুন")}</p><p className="text-[13.5px] text-ink-500">{tx(`${done} of ${list.length} launch steps done. Next: `, `${num(list.length)}টির মধ্যে ${num(done)}টি ধাপ সম্পন্ন। পরবর্তী: `)}<strong className="text-ink-800">{L(list.find((x) => !x.done) ?? list[0])}</strong></p></div>
                <Link href={(list.find((x) => !x.done) ?? list[0]).href}><Button>{tx("Continue", "চালিয়ে যান")}<ArrowRight className="h-4 w-4" /></Button></Link>
              </Card>
              <Stagger className="grid gap-3 sm:grid-cols-2">
                {list.map((x) => (
                  <StaggerItem key={x.k}><Link href={x.href} className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-raised">{x.done ? <CheckCircle2 className="h-5 w-5 text-success-600" /> : <Circle className="h-5 w-5 text-ink-300" />}<span className="flex-1 text-[13.5px] font-medium text-ink-800">{L(x)}</span><ArrowRight className="h-4 w-4 text-ink-300" /></Link></StaggerItem>
                ))}
              </Stagger>
            </div>
            <Card className="h-fit">
              <div className="flex items-center justify-between border-b border-line px-5 py-3.5"><p className="font-semibold text-ink-900">{tx("Offers", "অফার")}</p><Button size="sm" variant="secondary" onClick={() => { const o = createOffer(w, tx("New offer", "নতুন অফার")); router.push(`/app/studio/offers/${o.id}`); }}><Plus className="h-3.5 w-3.5" />{tx("New", "নতুন")}</Button></div>
              <ul className="divide-y divide-line">
                {offers.map((o) => <li key={o.id}><Link href={`/app/studio/offers/${o.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-ink-50/60"><div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium text-ink-900">{L(o.title)}</p><p className="text-[12px] text-ink-500">{tx("from", "শুরু")} {bdt(o.packages[0]?.price ?? 0)} · {rel(o.updatedAt)}</p></div><StatusBadge status={o.status} /></Link></li>)}
                {offers.length === 0 && <li className="px-5 py-6 text-center text-[13px] text-ink-500">{tx("No offers yet.", "এখনো কোনো অফার নেই।")}</li>}
              </ul>
            </Card>
          </div>
        );
      }}
    </StudioShell>
  );
}
