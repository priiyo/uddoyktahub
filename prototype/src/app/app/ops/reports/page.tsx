"use client";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { ModerationQueue } from "@/components/ops/moderation-queue";

/** X-03 Reports and complaints raised by users against listings and reviews (FR-GOV-003, M-05). */
export default function Reports() {
  const { tx } = useI18n();
  return (
    <div>
      <PageHeader title={tx("Reports and complaints", "রিপোর্ট ও অভিযোগ")} subtitle={tx("Content reported by buyers and sellers. Remove it or close the report with a reason.", "ক্রেতা ও বিক্রেতার রিপোর্ট করা কনটেন্ট। সরিয়ে দিন বা কারণসহ রিপোর্ট বন্ধ করুন।")} />
      <ModerationQueue kinds={["report"]} />
    </div>
  );
}
