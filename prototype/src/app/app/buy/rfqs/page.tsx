"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Button } from "@/components/ui/button";
import { SimNotice } from "@/components/ui/demo";

/** Buyer RFQ list (FR-ORD-001). RFQ is P1 with pilot inclusion pending AP-15: shown as a labelled working assumption. */
export default function BuyerRfqs() {
  const { tx, bdt, date, num } = useI18n();
  const { user, org, role } = useSession();
  const st = useApp();
  const router = useRouter();
  const rows = st.rfqs.filter((r) => r.buyerId === user?.id || (role === "INS" && r.orgId === org?.id));
  return (
    <div>
      <PageHeader title={tx("Requests for quotation", "কোটেশন অনুরোধ (আরএফকিউ)")} actions={<Link href="/app/buy/rfqs/new"><Button><Plus className="h-4 w-4" />{tx("New RFQ", "নতুন আরএফকিউ")}</Button></Link>} />
      <SimNotice tone="info" className="mb-4">{tx("RFQs and quotations are SRS P1 features whose pilot inclusion awaits decision AP-15. This flow is a working assumption.", "আরএফকিউ ও কোটেশন SRS P1 ফিচার; পাইলটে থাকবে কি না AP-15 সিদ্ধান্তের অপেক্ষায়। এই প্রবাহ কার্যকর অনুমান।")}</SimNotice>
      <DataTable rows={rows} onRowClick={(r) => router.push(`/app/buy/rfqs/${r.id}`)} search={(r) => `${r.code} ${r.title}`} empty={{ title: tx("No RFQs yet", "এখনো কোনো আরএফকিউ নেই"), action: <Link href="/app/buy/rfqs/new"><Button size="sm">{tx("Create one", "একটি তৈরি করুন")}</Button></Link> }}
        columns={[
          { key: "c", header: tx("RFQ", "আরএফকিউ"), cell: (r) => <span className="font-mono text-[12.5px]">{r.code}</span> },
          { key: "t", header: tx("Title", "শিরোনাম"), cell: (r) => <span className="font-medium text-ink-900">{r.title}</span> },
          { key: "b", header: tx("Budget", "বাজেট"), cell: (r) => `${bdt(r.budgetMin)}–${bdt(r.budgetMax)}`, hideOnMobile: true },
          { key: "q", header: tx("Quotes", "কোটেশন"), cell: (r) => num(st.quotes.filter((q) => q.rfqId === r.id && q.status !== "withdrawn").length), align: "right" },
          { key: "d", header: tx("Deadline", "শেষ তারিখ"), cell: (r) => date(r.deadline), sort: (r) => r.deadline, hideOnMobile: true },
          { key: "s", header: tx("Status", "অবস্থা"), cell: (r) => <StatusBadge status={r.status} /> },
        ]} />
    </div>
  );
}
