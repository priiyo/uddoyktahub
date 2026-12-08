"use client";
import Link from "next/link";
import { Inbox, Megaphone, MousePointerClick, Send } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Funnel, HBars } from "@/components/charts";
import { StatusTag } from "@/components/ui/demo";
import { isPaidOrder } from "@/services/metrics";

/** D17 Marketing & Engagement: campaigns (C), leads (C), events (C), notifications (A, FR-COM-001…004), conversion funnel (A, FR-ANL-002). */
export default function MarketingDashboard() {
  const { tx, num, pct } = useI18n();
  const st = useApp();
  const delivered = st.outbox.filter((o) => o.status === "delivered").length;
  const learners = new Set(st.enrollments.map((e) => e.userId)).size;
  const studios = new Set(st.studios.map((s) => s.ownerId)).size;
  const sellers = new Set(st.listings.filter((l) => l.status === "published").map((l) => l.sellerId)).size;
  const earners = new Set(st.orders.filter((o) => isPaidOrder(o.status)).map((o) => o.sellerId)).size;
  return (
    <div>
      <DashHeader id="D17" subtitle={tx("Reach, enquiries and the Learn → Earn funnel.", "পৌঁছানো, জিজ্ঞাসা ও শিখুন → আয় ফানেল।")} actions={<Link href="/app/admin/marketing"><Button>{tx("Marketing console", "মার্কেটিং কনসোল")}</Button></Link>} />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard demo label={tx("Active campaigns", "সক্রিয় ক্যাম্পেইন")} value={st.campaigns.filter((c) => c.status === "running" || c.status === "scheduled").length} format={num} icon={<Megaphone />} />
        <StatCard demo label={tx("New enquiries", "নতুন জিজ্ঞাসা")} value={st.leads.filter((l) => l.status === "new").length} format={num} icon={<Inbox />} tone="#9a5b00" />
        <StatCard label={tx("Messages delivered (outbox)", "পৌঁছানো বার্তা (আউটবক্স)")} value={delivered} format={num} icon={<Send />} tone="#2563a8" />
        <StatCard label={tx("Learner → earner rate", "শিক্ষার্থী → আয়কারী হার")} value={learners ? (earners / learners) * 100 : 0} format={(n) => pct(n, 0)} icon={<MousePointerClick />} tone="#1d7a65" />
      </Stagger>
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-2"><p className="font-semibold text-ink-900">{tx("Conversion funnel", "রূপান্তর ফানেল")}</p><StatusTag status="A" refs="FR-ANL-002" /></div>
          <p className="text-[12px] text-ink-500">{tx("Counted live from the demo data: people, not events.", "ডেমো ডেটা থেকে সরাসরি গণনা: ব্যক্তি, ইভেন্ট নয়।")}</p>
          <div className="mt-4"><Funnel steps={[{ label: tx("Registered", "নিবন্ধিত"), value: st.users.length }, { label: tx("Enrolled in a course", "কোর্সে ভর্তি"), value: learners }, { label: tx("Started Business Studio", "বিজনেস স্টুডিও শুরু"), value: studios }, { label: tx("Published a listing", "লিস্টিং প্রকাশ"), value: sellers }, { label: tx("First paid order", "প্রথম পরিশোধিত অর্ডার"), value: earners }]} format={num} /></div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2"><p className="font-semibold text-ink-900">{tx("Campaign conversions", "ক্যাম্পেইন রূপান্তর")}</p><StatusTag status="C" /></div>
          <p className="text-[12px] text-ink-500">{tx("Generated numbers (DEMO).", "তৈরি করা সংখ্যা (ডেমো)।")}</p>
          <div className="mt-4"><HBars items={st.campaigns.map((c) => ({ label: c.name, value: c.converted, hint: `${num(c.sent)} ${tx("sent", "পাঠানো")}` }))} format={num} color="#9a5b00" /></div>
        </Card>
      </div>
      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
        <PlaceholderPanel status="C" title={tx("Campaigns", "ক্যাম্পেইন")} note={tx("No SRS basis beyond Appendix F. Proposal only; nothing is sent.", "পরিশিষ্ট F ছাড়া SRS-এ ভিত্তি নেই। শুধু প্রস্তাব; কিছুই পাঠানো হয় না।")} />
        <PlaceholderPanel status="C" title={tx("Leads", "লিড")} note={tx("Based only on the Visitor 'enquiry' in SRS §2.3. Contact form enquiries are stored in this browser.", "শুধু SRS §২.৩-এর ভিজিটর 'জিজ্ঞাসা'-র ওপর ভিত্তি করে। যোগাযোগ ফর্মের জিজ্ঞাসা এই ব্রাউজারে রাখা হয়।")} />
        <PlaceholderPanel status="C" title={tx("Events", "ইভেন্ট")} note={tx("No SRS basis beyond Appendix F. Sample events only.", "পরিশিষ্ট F ছাড়া SRS-এ ভিত্তি নেই। শুধু নমুনা ইভেন্ট।")} />
      </div>
    </div>
  );
}
