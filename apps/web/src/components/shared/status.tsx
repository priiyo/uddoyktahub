"use client";
import { Badge, type Tone } from "@/components/ui/badge";
import { useI18n } from "@/i18n";

/** One place that maps every record status in the DEMO to a colour and a bilingual label. */
const S: Record<string, [Tone, string, string]> = {
  active: ["success", "Active", "সক্রিয়"],
  pending: ["warning", "Pending", "অপেক্ষমাণ"],
  suspended: ["danger", "Suspended", "স্থগিত"],
  verified: ["success", "Verified", "যাচাইকৃত"],
  unverified: ["neutral", "Unverified", "অযাচাইকৃত"],
  rejected: ["danger", "Rejected", "প্রত্যাখ্যাত"],
  approved: ["success", "Approved", "অনুমোদিত"],
  info_requested: ["info", "Info requested", "তথ্য চাওয়া হয়েছে"],
  published: ["success", "Published", "প্রকাশিত"],
  draft: ["neutral", "Draft", "খসড়া"],
  review: ["warning", "In review", "পর্যালোচনায়"],
  submitted: ["info", "Submitted", "জমা দেওয়া হয়েছে"],
  changes: ["warning", "Changes requested", "পরিবর্তন চাওয়া হয়েছে"],
  graded: ["success", "Graded", "মূল্যায়িত"],
  returned: ["warning", "Returned", "ফেরত"],
  completed: ["success", "Completed", "সম্পন্ন"],
  withdrawn: ["neutral", "Withdrawn", "প্রত্যাহৃত"],
  waitlist: ["info", "Waitlist", "অপেক্ষা তালিকা"],
  invited: ["info", "Invited", "আমন্ত্রিত"],
  running: ["brand", "Running", "চলমান"],
  rolled_back: ["warning", "Rolled back", "রোলব্যাক"],
  mitigated: ["warning", "Mitigated", "প্রশমিত"],
  planned: ["info", "Planned", "পরিকল্পিত"],
  closed: ["neutral", "Closed", "বন্ধ"],
  open: ["info", "Open", "খোলা"],
  quoted: ["brand", "Quotes received", "কোটেশন পাওয়া গেছে"],
  awarded: ["success", "Awarded", "প্রদত্ত"],
  cancelled: ["neutral", "Cancelled", "বাতিল"],
  shortlisted: ["brand", "Shortlisted", "শর্টলিস্টেড"],
  accepted: ["success", "Accepted", "গৃহীত"],
  declined: ["neutral", "Declined", "প্রত্যাখ্যাত"],
  pending_payment: ["warning", "Awaiting payment", "পেমেন্টের অপেক্ষায়"],
  paid: ["info", "Paid", "পরিশোধিত"],
  in_progress: ["brand", "In progress", "চলমান"],
  delivered: ["info", "Delivered", "ডেলিভারড"],
  revision: ["warning", "Revision", "রিভিশন"],
  disputed: ["danger", "Disputed", "বিরোধপূর্ণ"],
  refunded: ["neutral", "Refunded", "ফেরতকৃত"],
  created: ["neutral", "Created", "তৈরি"],
  succeeded: ["success", "Succeeded", "সফল"],
  failed: ["danger", "Failed", "ব্যর্থ"],
  partially_refunded: ["warning", "Part refunded", "আংশিক ফেরত"],
  issued: ["info", "Issued", "ইস্যুকৃত"],
  overdue: ["danger", "Overdue", "মেয়াদোত্তীর্ণ"],
  void: ["neutral", "Void", "বাতিল"],
  requested: ["warning", "Requested", "অনুরোধকৃত"],
  processed: ["success", "Processed", "প্রক্রিয়াকৃত"],
  scheduled: ["info", "Scheduled", "নির্ধারিত"],
  processing: ["brand", "Processing", "প্রক্রিয়াধীন"],
  settled: ["success", "Settled", "নিষ্পত্তি"],
  matched: ["success", "Matched", "মিলেছে"],
  on_hold: ["danger", "On hold", "আটকে আছে"],
  trial: ["info", "Trial", "ট্রায়াল"],
  past_due: ["danger", "Past due", "বকেয়া"],
  investigating: ["warning", "Investigating", "তদন্তাধীন"],
  resolved_buyer: ["success", "Resolved · buyer", "নিষ্পত্তি · ক্রেতা"],
  resolved_seller: ["success", "Resolved · seller", "নিষ্পত্তি · বিক্রেতা"],
  resolved: ["success", "Resolved", "সমাধানকৃত"],
  flagged: ["danger", "Flagged", "চিহ্নিত"],
  hidden: ["neutral", "Hidden", "লুকানো"],
  removed: ["neutral", "Removed", "অপসারিত"],
  valid: ["success", "Valid", "বৈধ"],
  revoked: ["danger", "Revoked", "বাতিলকৃত"],
  clean: ["success", "Clean", "নিরাপদ"],
  operational: ["success", "Operational", "সচল"],
  degraded: ["warning", "Degraded", "দুর্বল"],
  down: ["danger", "Down", "বন্ধ"],
  queued: ["neutral", "Queued", "সারিতে"],
  sent: ["info", "Sent", "পাঠানো"],
  present: ["success", "Present", "উপস্থিত"],
  absent: ["danger", "Absent", "অনুপস্থিত"],
  late: ["warning", "Late", "দেরি"],
  low: ["neutral", "Low", "নিম্ন"],
  normal: ["info", "Normal", "সাধারণ"],
  high: ["warning", "High", "উচ্চ"],
  urgent: ["danger", "Urgent", "জরুরি"],
  info: ["info", "Info", "তথ্য"],
  notice: ["brand", "Notice", "নোটিশ"],
  warning: ["warning", "Warning", "সতর্কতা"],
  critical: ["danger", "Critical", "গুরুতর"],
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const { lang } = useI18n();
  const m = S[status] ?? (["neutral", status, status] as [Tone, string, string]);
  return (
    <Badge tone={m[0]} dot className={className}>
      {lang === "bn" ? m[2] : m[1]}
    </Badge>
  );
}
export function statusLabel(status: string, lang: "en" | "bn") {
  const m = S[status];
  return m ? (lang === "bn" ? m[2] : m[1]) : status;
}
