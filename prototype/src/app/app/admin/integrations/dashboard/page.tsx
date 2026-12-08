"use client";
import Link from "next/link";
import { Activity, AlertOctagon, Copy, PlugZap } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { DashHeader, PlaceholderPanel } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { Card } from "@/components/ui/card";
import { HBars } from "@/components/charts";
import { Button } from "@/components/ui/button";

/** D18 API & Integration Monitoring: API health (C), payment callbacks (B), external integrations (B), failures (B) + blueprint addition: replay duplicate callback (in X-18). */
export default function IntegrationsDashboard() {
  const { tx, num, dec } = useI18n();
  const st = useApp();
  const cbs = st.payments.flatMap((p) => p.callbacks);
  const dup = cbs.filter((c) => c.duplicate).length;
  const failed = st.payments.filter((p) => p.status === "failed").length + st.outbox.filter((o) => o.status === "failed").length;
  return (
    <div>
      <DashHeader id="D18" subtitle={tx("Provider health, callbacks and failures (all simulated).", "প্রোভাইডারের অবস্থা, কলব্যাক ও ব্যর্থতা (সব সিমুলেটেড)।")} actions={<Link href="/app/admin/integrations"><Button>{tx("Integrations console", "ইন্টিগ্রেশন কনসোল")}</Button></Link>} />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Providers up", "সচল প্রোভাইডার")} value={st.apiServices.filter((s) => s.status === "operational").length} format={(n) => `${num(n)}/${num(st.apiServices.length)}`} icon={<PlugZap />} />
        <StatCard label={tx("Callbacks received", "প্রাপ্ত কলব্যাক")} value={cbs.length} format={num} icon={<Activity />} tone="#2563a8" />
        <StatCard label={tx("Duplicates ignored", "উপেক্ষিত ডুপ্লিকেট")} value={dup} format={num} icon={<Copy />} tone="#9a5b00" />
        <StatCard label={tx("Failures (payments + messages)", "ব্যর্থতা (পেমেন্ট + বার্তা)")} value={failed} format={num} icon={<AlertOctagon />} tone="#b42318" />
      </Stagger>
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-5"><p className="font-semibold text-ink-900">{tx("Error rate by provider (%)", "প্রোভাইডার অনুযায়ী ত্রুটির হার (%)")}</p><div className="mt-3"><HBars items={st.apiServices.map((s) => ({ label: s.name.replace(/ \(.*\)/, ""), value: s.errorRate }))} format={(n) => `${dec(n, 1)}%`} color="#b42318" /></div></Card>
        <Card className="p-5"><p className="font-semibold text-ink-900">{tx("Latency by provider (ms)", "প্রোভাইডার অনুযায়ী লেটেন্সি (মি.সে)")}</p><div className="mt-3"><HBars items={st.apiServices.map((s) => ({ label: s.name.replace(/ \(.*\)/, ""), value: s.latencyMs }))} format={num} color="#2563a8" /></div></Card>
      </div>
      <div className="mt-5"><PlaceholderPanel status="C" title={tx("API health checks", "এপিআই হেলথ চেক")} note={tx("Real uptime probes and alerting need a backend and monitoring stack. Values above are simulated.", "আসল আপটাইম প্রোব ও সতর্কতার জন্য ব্যাকএন্ড ও পর্যবেক্ষণ ব্যবস্থা দরকার। উপরের মানগুলো সিমুলেটেড।")} /></div>
    </div>
  );
}
