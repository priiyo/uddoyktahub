"use client";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { ModerationQueue } from "@/components/ops/moderation-queue";

/** X-02 Moderation queue: new and edited listings, Studio offers, flagged reviews (FR-MKT-003/005, FR-BIZ-008). */
export default function Moderation() {
  const { tx } = useI18n();
  return (
    <div>
      <PageHeader title={tx("Moderation", "মডারেশন")} subtitle={tx("Nothing goes live without a person approving it. AI flags only advise.", "মানুষের অনুমোদন ছাড়া কিছুই প্রকাশ হয় না। এআই ফ্ল্যাগ শুধু পরামর্শ দেয়।")} />
      <ModerationQueue kinds={["listing", "offer", "review"]} />
    </div>
  );
}
