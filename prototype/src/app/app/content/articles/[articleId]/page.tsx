"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import { Save, Send, UploadCloud } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/empty";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import type { Article } from "@/data/types";

/** Knowledge-base article editor (D16 knowledge base / resources / publishing). */
export default function ArticleEditor() {
  const { articleId } = useParams<{ articleId: string }>();
  const { tx, L } = useI18n();
  const { role } = useSession();
  const st = useApp();
  const a = st.articles.find((x) => x.id === articleId);
  const [d, setD] = useState<Article | undefined>(a);
  if (!a || !d) return <EmptyState title={tx("Article not found", "নিবন্ধ পাওয়া যায়নি")} />;
  const ro = role === "AUD";
  function save(status?: Article["status"]) {
    if (!d!.title.en.trim() || !d!.title.bn.trim()) return toast.error(tx("Both titles are required", "দুই শিরোনামই প্রয়োজন"));
    st.patch("articles", a!.id, { ...d!, status: status ?? d!.status, updatedAt: new Date().toISOString() });
    setD({ ...d!, status: status ?? d!.status });
    audit(`article.${status ?? "save"}`, "article", a!.id);
    toast.success(status === "published" ? tx("Published", "প্রকাশিত") : status === "review" ? tx("Sent for review", "পর্যালোচনায় পাঠানো হয়েছে") : tx("Saved", "সংরক্ষিত"));
  }
  return (
    <div>
      <PageHeader crumbs={[{ label: tx("Content", "কনটেন্ট"), href: "/app/content" }, { label: L(d.title) }]} title={L(d.title)} meta={<StatusBadge status={d.status} />}
        actions={!ro && <><Button variant="secondary" onClick={() => save()}><Save className="h-4 w-4" />{tx("Save", "সংরক্ষণ")}</Button>{role === "ADM" ? <Button onClick={() => save("published")}><UploadCloud className="h-4 w-4" />{tx("Publish", "প্রকাশ")}</Button> : <Button onClick={() => save("review")}><Send className="h-4 w-4" />{tx("Submit for review", "পর্যালোচনায় জমা")}</Button>}</>} />
      <Card className="grid gap-4 p-5 sm:grid-cols-2">
        <Field label={tx("Title (English)", "শিরোনাম (ইংরেজি)")} required><Input disabled={ro} value={d.title.en} onChange={(e) => setD({ ...d, title: { ...d.title, en: e.target.value } })} /></Field>
        <Field label={tx("Title (Bangla)", "শিরোনাম (বাংলা)")} required><Input lang="bn" disabled={ro} value={d.title.bn} onChange={(e) => setD({ ...d, title: { ...d.title, bn: e.target.value } })} /></Field>
        <Field label={tx("Body (English)", "মূল লেখা (ইংরেজি)")}><Textarea rows={8} disabled={ro} value={d.body.en} onChange={(e) => setD({ ...d, body: { ...d.body, en: e.target.value } })} /></Field>
        <Field label={tx("Body (Bangla)", "মূল লেখা (বাংলা)")}><Textarea lang="bn" rows={8} disabled={ro} value={d.body.bn} onChange={(e) => setD({ ...d, body: { ...d.body, bn: e.target.value } })} /></Field>
        <Field label={tx("Category", "বিভাগ")}><Select disabled={ro} value={d.category} onChange={(e) => setD({ ...d, category: e.target.value as Article["category"] })}>{["getting-started", "learning", "selling", "buying", "payments", "account", "resources"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
        <Field label={tx("Audience", "পাঠক")}><Select disabled={ro} value={d.audience} onChange={(e) => setD({ ...d, audience: e.target.value as Article["audience"] })}><option value="public">{tx("Public help centre", "পাবলিক হেল্প সেন্টার")}</option><option value="members">{tx("Members only", "শুধু সদস্য")}</option></Select></Field>
      </Card>
    </div>
  );
}
