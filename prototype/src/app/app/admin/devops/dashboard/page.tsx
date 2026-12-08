"use client";
import Link from "next/link";
import { Activity, DatabaseBackup, Rocket, Siren } from "lucide-react";
import { useI18n } from "@/i18n";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AreaChart } from "@/components/charts";
import { SimNotice } from "@/components/ui/demo";
import { backups, deployments, incidentsSeed, latencySeries, uptimeSeries } from "@/data/seed/devops";

/** D20 System & DevOps: infrastructure, deployment, monitoring, backups, incidents. All five functions are status C (no FR). */
export default function DevopsDashboard() {
  const { tx, num, dec, date } = useI18n();
  const labels = latencySeries.map((_, i) => date(new Date(Date.now() - (13 - i) * 864e5).toISOString(), "short"));
  const avgUp = uptimeSeries.reduce((a, b) => a + b, 0) / uptimeSeries.length;
  return (
    <div>
      <DashHeader id="D20" subtitle={tx("Infrastructure, releases and resilience. Sample values only.", "অবকাঠামো, রিলিজ ও স্থিতিশীলতা। শুধু নমুনা মান।")} actions={<Link href="/app/admin/devops"><Button>{tx("DevOps console", "ডেভঅপস কনসোল")}</Button></Link>} />
      <SimNotice className="mb-4">{tx("Every figure on this dashboard is simulated. The SRS sets availability and recovery expectations (NFR, §13.2) but RPO/RTO values are still TBD.", "এই ড্যাশবোর্ডের প্রতিটি সংখ্যা সিমুলেটেড। SRS প্রাপ্যতা ও পুনরুদ্ধারের প্রত্যাশা দিয়েছে (NFR, §১৩.২) কিন্তু RPO/RTO মান এখনো ঠিক হয়নি।")}</SimNotice>
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard demo label={tx("Uptime, 14 days", "আপটাইম, ১৪ দিন")} value={avgUp} format={(n) => `${dec(n, 2)}%`} icon={<Activity />} spark={uptimeSeries} />
        <StatCard demo label={tx("Production releases", "প্রোডাকশন রিলিজ")} value={deployments.filter((d) => d.env === "production").length} format={num} icon={<Rocket />} tone="#2563a8" />
        <StatCard demo label={tx("Backups OK (last 4)", "সফল ব্যাকআপ (শেষ ৪)")} value={backups.filter((b) => b.status === "ok").length} format={(n) => `${num(n)}/${num(backups.length)}`} icon={<DatabaseBackup />} tone="#9a5b00" />
        <StatCard demo label={tx("Open incidents", "খোলা ইনসিডেন্ট")} value={incidentsSeed.filter((i) => i.status !== "resolved").length} format={num} icon={<Siren />} tone="#b42318" />
      </Stagger>
      <Card className="mt-5 p-5">
        <p className="font-semibold text-ink-900">{tx("p95 response time (ms)", "p95 রেসপন্স টাইম (মি.সে)")}</p>
        <p className="text-[12px] text-ink-500">{tx("The spike is the v0.9.3 checkout regression that was rolled back.", "উঁচু অংশটি v0.9.3 চেকআউট সমস্যা, যা রোলব্যাক করা হয়েছে।")}</p>
        <div className="mt-3"><AreaChart labels={labels} series={[{ name: "p95", values: latencySeries, color: "#2563a8" }]} format={num} /></div>
      </Card>
      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
        <PlaceholderPanel status="C" title={tx("Infrastructure", "অবকাঠামো")} note={tx("Environments and hosting follow §9.3/§9.4. App D's Kubernetes diagram conflicts with the SRS body (CF, AP-21) and is not shown as a decision.", "পরিবেশ ও হোস্টিং §৯.৩/§৯.৪ অনুযায়ী। পরিশিষ্ট D-র Kubernetes চিত্র SRS মূল অংশের সাথে সাংঘর্ষিক (CF, AP-21), তাই সিদ্ধান্ত হিসেবে দেখানো হয়নি।")} />
        <PlaceholderPanel status="C" title={tx("Deployment", "ডিপ্লয়মেন্ট")} note={tx("Release history is sample data. A real pipeline needs the production stack decision.", "রিলিজ ইতিহাস নমুনা ডেটা। আসল পাইপলাইনের জন্য প্রোডাকশন স্ট্যাকের সিদ্ধান্ত দরকার।")} />
        <PlaceholderPanel status="C" title={tx("Monitoring", "পর্যবেক্ষণ")} note={tx("Uptime and latency are generated values. Real probes and alerts need a backend.", "আপটাইম ও লেটেন্সি তৈরি করা মান। আসল প্রোব ও সতর্কতার জন্য ব্যাকএন্ড দরকার।")} />
        <PlaceholderPanel status="C" title={tx("Backups and incidents", "ব্যাকআপ ও ইনসিডেন্ট")} note={tx("NFR-DR-001…003 are non-functional. RPO/RTO are TBD, so no target is shown as met.", "NFR-DR-001…003 অ-কার্যকরী। RPO/RTO ঠিক হয়নি, তাই কোনো লক্ষ্য পূরণ হয়েছে বলে দেখানো হয়নি।")} />
      </div>
    </div>
  );
}
