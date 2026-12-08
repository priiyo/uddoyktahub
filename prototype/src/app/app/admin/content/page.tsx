"use client";
import { useState } from "react";
import Link from "next/link";
import { Megaphone } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { addAnnouncement } from "@/services/admin";
import { audit } from "@/services/core";
import { ROLES } from "@/lib/rbac";
import type { RoleCode } from "@/data/types";

/** X-11 Platform content: announcements and links to the knowledge base and course publishing (FR-ADM-006). */
export default function AdminContent() {
  const { tx, L, rel } = useI18n();
  const st = useApp();
  const [f, setF] = useState({ en: "", bn: "", ben: "", bbn: "", aud: "all" });
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={tx("Platform content", "প্ল্যাটফর্ম কনটেন্ট")} subtitle={tx("Announcements shown across the app. Courses and help articles are managed in Content & knowledge.", "অ্যাপজুড়ে দেখানো ঘোষণা। কোর্স ও সহায়তা লেখা কনটেন্ট ও জ্ঞানভান্ডারে পরিচালিত হয়।")} actions={<Link href="/app/content"><Button variant="secondary">{tx("Content & knowledge", "কনটেন্ট ও জ্ঞানভান্ডার")}</Button></Link>} />
      <Card className="space-y-3 p-5">
        <p className="flex items-center gap-2 font-semibold text-ink-900"><Megaphone className="h-4 w-4" />{tx("New announcement", "নতুন ঘোষণা")}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={tx("Title (English)", "শিরোনাম (ইংরেজি)")}><Input value={f.en} onChange={(e) => setF({ ...f, en: e.target.value })} /></Field>
          <Field label={tx("Title (Bangla)", "শিরোনাম (বাংলা)")}><Input value={f.bn} onChange={(e) => setF({ ...f, bn: e.target.value })} /></Field>
          <Field label={tx("Message (English)", "বার্তা (ইংরেজি)")}><Textarea rows={2} value={f.ben} onChange={(e) => setF({ ...f, ben: e.target.value })} /></Field>
          <Field label={tx("Message (Bangla)", "বার্তা (বাংলা)")}><Textarea rows={2} value={f.bbn} onChange={(e) => setF({ ...f, bbn: e.target.value })} /></Field>
          <Field label={tx("Audience", "শ্রোতা")}><Select value={f.aud} onChange={(e) => setF({ ...f, aud: e.target.value })}><option value="all">{tx("Everyone", "সবাই")}</option>{(Object.keys(ROLES) as RoleCode[]).filter((r) => r !== "VIS").map((r) => <option key={r} value={r}>{L(ROLES[r].name)}</option>)}</Select></Field>
        </div>
        <div className="flex justify-end"><Button disabled={f.en.trim().length < 4 || f.bn.trim().length < 2} onClick={() => { addAnnouncement({ en: f.en, bn: f.bn }, { en: f.ben, bn: f.bbn || f.ben }, f.aud); setF({ en: "", bn: "", ben: "", bbn: "", aud: "all" }); toast.success(tx("Announcement published", "ঘোষণা প্রকাশিত")); }}>{tx("Publish", "প্রকাশ")}</Button></div>
      </Card>
      <Card className="mt-4 divide-y divide-line">{[...st.announcements].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((a) => (
        <div key={a.id} className="flex items-start gap-4 px-5 py-3.5"><div className="min-w-0 flex-1"><p className="text-[14px] font-medium text-ink-900">{L(a.title)}</p><p className="text-[12.5px] text-ink-600">{L(a.body)}</p><p className="text-[11.5px] text-ink-400">{a.audience === "all" ? tx("Everyone", "সবাই") : L(ROLES[a.audience].short)} · {rel(a.createdAt)}</p></div><Switch checked={a.active} onChange={(v) => { st.patch("announcements", a.id, { active: v }); audit(v ? "announcement.show" : "announcement.hide", "announcement", a.id); }} label={L(a.title)} /></div>))}</Card>
    </div>
  );
}
