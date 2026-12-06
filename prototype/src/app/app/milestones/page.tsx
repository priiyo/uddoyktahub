"use client";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Timeline } from "@/components/shared/timeline";
import { milestones } from "@/services/ent";

/** E-05 milestone evidence (FR-ENT-007). Recorded automatically from platform events, so they can feed sponsor reports. */
export default function Milestones() {
  const { tx, L, date } = useI18n();
  const { user } = useSession();
  const st = useApp();
  if (!user) return null;
  const ms = milestones(st, user.id);
  const firstOpen = ms.findIndex((m) => !m.at);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader crumbs={[{ label: tx("Home", "হোম"), href: "/app/start" }, { label: tx("Milestones", "মাইলফলক") }]} title={tx("Milestones", "মাইলফলক")} subtitle={tx("Recorded from real platform events: your workspace, listings, orders and verified payments. Sponsors see these as outcomes.", "প্ল্যাটফর্মের প্রকৃত ঘটনা থেকে লিপিবদ্ধ: ওয়ার্কস্পেস, লিস্টিং, অর্ডার ও যাচাইকৃত পেমেন্ট। স্পনসররা এগুলো ফলাফল হিসেবে দেখেন।")} />
      <Card className="p-6">
        <Timeline items={ms.map((m, i) => ({ title: L(m.label), meta: m.at ? `${date(m.at, "long")} · ${tx("Evidence", "প্রমাণ")}: ${m.evidence ?? "—"}` : tx("Waiting for this event", "এই ঘটনার অপেক্ষায়"), state: m.at ? "done" : i === firstOpen ? "current" : "upcoming" }))} />
      </Card>
    </div>
  );
}
