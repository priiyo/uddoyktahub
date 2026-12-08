"use client";
import { useState } from "react";
import Link from "next/link";
import { Copy, RefreshCcw } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status";
import { SimNotice, StatusTag } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { replayCallback, setServiceStatus } from "@/services/admin";

/** X-18 Integrations console: provider status (simulated), callback log and the 'replay duplicate callback' demo device (blueprint addition, FR-PAY-004). */
export default function Integrations() {
  const { tx, num, dec, dateTime } = useI18n();
  const st = useApp();
  const [n, setN] = useState(8);
  const callbacks = st.payments.flatMap((p) => p.callbacks.map((c, i) => ({ ...c, p, key: `${p.id}-${i}` }))).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <div>
      <PageHeader title={tx("Integrations", "ইন্টিগ্রেশন")} subtitle={tx("Payment, SMS, email, storage and AI providers.", "পেমেন্ট, এসএমএস, ইমেইল, স্টোরেজ ও এআই প্রোভাইডার।")} actions={<Link href="/app/admin/integrations/dashboard"><Button variant="secondary">{tx("Monitoring dashboard", "পর্যবেক্ষণ ড্যাশবোর্ড")}</Button></Link>} />
      <SimNotice className="mb-4">{tx("No real provider is connected. Status can be changed here to rehearse incidents. Which providers to use is pending a decision.", "কোনো আসল প্রোভাইডার সংযুক্ত নয়। ঘটনার মহড়ার জন্য এখানে অবস্থা বদলানো যায়। কোন প্রোভাইডার ব্যবহার হবে তা সিদ্ধান্তের অপেক্ষায়।")}</SimNotice>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{st.apiServices.map((s) => (
        <Card key={s.id} className="p-4">
          <div className="flex items-center justify-between gap-2"><p className="text-[14px] font-medium text-ink-900">{s.name}</p><StatusBadge status={s.status} /></div>
          <p className="mt-1 text-[12.5px] text-ink-500">{tx(`${num(s.latencyMs)} ms · ${dec(s.errorRate, 1)}% errors · ${num(s.calls24h)} calls/24h`, `${num(s.latencyMs)} মি.সে · ${dec(s.errorRate, 1)}% ত্রুটি · ২৪ ঘণ্টায় ${num(s.calls24h)} কল`)}</p>
          <div className="mt-3 flex gap-1.5">{(["operational", "degraded", "down"] as const).map((x) => <Button key={x} size="sm" variant={s.status === x ? "primary" : "ghost"} onClick={() => { setServiceStatus(s.id, x); toast.info(tx(`${s.name}: ${x} (simulated)`, `${s.name}: ${x} (সিমুলেটেড)`)); }}>{x}</Button>)}</div>
        </Card>))}</div>
      <Card className="mt-5">
        <CardHeader title={<span className="flex items-center gap-2">{tx("Payment callbacks", "পেমেন্ট কলব্যাক")}<StatusTag status="B" /></span>} subtitle={tx("Replay sends the last event again. The platform must ignore it (idempotency).", "রিপ্লে শেষ ইভেন্টটি আবার পাঠায়। প্ল্যাটফর্মকে এটি উপেক্ষা করতে হবে (আইডেমপোটেন্সি)।")} />
        <ul className="divide-y divide-line">{callbacks.slice(0, n).map((c) => (
          <li key={c.key} className="flex flex-wrap items-center gap-3 px-5 py-2.5 text-[13px]">
            {c.duplicate ? <Copy className="h-4 w-4 text-warning-600" /> : <RefreshCcw className="h-4 w-4 text-ink-400" />}
            <span className="min-w-0 flex-1"><span className="font-mono text-[12.5px] text-ink-900">{c.event}</span><span className="block text-[12px] text-ink-500">{c.p.code} · {c.p.pspRef} · {dateTime(c.at)}{c.duplicate ? tx(" · duplicate ignored", " · ডুপ্লিকেট উপেক্ষিত") : ""}</span></span>
            {!c.duplicate && c.event.endsWith("succeeded") && <Button size="sm" variant="ghost" onClick={() => { const before = st.orders.find((o) => o.id === c.p.orderId)?.status; replayCallback(c.p.id); toast.success(tx(`Duplicate logged and ignored. Order status unchanged (${before ?? "n/a"}).`, `ডুপ্লিকেট লগ হয়ে উপেক্ষিত। অর্ডারের অবস্থা অপরিবর্তিত (${before ?? "n/a"})।`)); }}>{tx("Replay duplicate", "ডুপ্লিকেট রিপ্লে")}</Button>}
          </li>))}</ul>
        {callbacks.length > n && <div className="border-t border-line p-3 text-center"><Button size="sm" variant="ghost" onClick={() => setN(n + 10)}>{tx("Show more", "আরও দেখুন")}</Button></div>}
      </Card>
    </div>
  );
}
