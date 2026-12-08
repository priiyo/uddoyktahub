"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import { Check, MessageSquareWarning, PencilLine, Save, Send, Undo2, UploadCloud } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { ApprovalTracker } from "@/components/shared/approval-tracker";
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
import { audit, notify } from "@/services/core";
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
  const [editing, setEditing] = useState(false);
  const [ask, setAsk] = useState(false);
  const [note, setNote] = useState("");
  const waiting = role !== "ADM" && d.status === "review";
  const live = d.status === "published" && !editing;
  const ro = role === "AUD" || waiting || live;
  const me = st.session.userId!;
  function save(status?: Article["status"]) {
    if (!d!.title.en.trim() || !d!.title.bn.trim()) return toast.error(tx("Both titles are required", "দুই শিরোনামই প্রয়োজন"));
    const now = new Date().toISOString();
    const next: Article = { ...d!, status: status ?? d!.status, updatedAt: now, ...(status === "review" ? { submittedAt: now, submittedBy: me, reviewNote: undefined } : {}), ...(status === "published" ? { publishedAt: now, publishedBy: me, reviewNote: undefined } : {}) };
    st.patch("articles", a!.id, next);
    setD(next); setEditing(false);
    audit(`article.${status ?? "save"}`, "article", a!.id);
    if (status === "review") st.memberships.filter((m) => m.roles.includes("ADM")).forEach((m) => notify(m.userId, { en: "Article submitted for review", bn: "নিবন্ধ পর্যালোচনায় জমা" }, next.title, "system", `/app/content/articles/${a!.id}`));
    if (status === "published" && next.submittedBy && next.submittedBy !== me) notify(next.submittedBy, { en: "Your article is approved and live", bn: "আপনার নিবন্ধ অনুমোদিত ও প্রকাশিত" }, next.title, "system", `/app/content/articles/${a!.id}`);
    toast.success(status === "published" ? tx("Published", "প্রকাশিত") : status === "review" ? tx("Sent for review", "পর্যালোচনায় পাঠানো হয়েছে") : tx("Saved", "সংরক্ষিত"));
  }
  function setStatus(status: Article["status"], extra: Partial<Article> = {}) {
    const next: Article = { ...d!, ...extra, status, updatedAt: new Date().toISOString() };
    st.patch("articles", a!.id, next); setD(next);
    audit(`article.${status}`, "article", a!.id, { detail: extra.reviewNote });
  }
  const reviewer = tx("Admin", "অ্যাডমিন");
  return (
    <div>
      <PageHeader crumbs={[{ label: tx("Content", "কনটেন্ট"), href: "/app/content" }, { label: L(d.title) }]} title={L(d.title)} meta={<StatusBadge status={d.status} />}
        actions={role !== "AUD" && (waiting ? <Button variant="secondary" onClick={() => { setStatus("draft"); toast.info(tx("Withdrawn. You can edit again.", "ফিরিয়ে নেওয়া হয়েছে। আবার সম্পাদনা করতে পারবেন।")); }}><Undo2 className="h-4 w-4" />{tx("Withdraw to edit", "ফিরিয়ে নিয়ে সম্পাদনা")}</Button>
          : live ? <Button onClick={() => setEditing(true)}><PencilLine className="h-4 w-4" />{tx("Edit article", "নিবন্ধ সম্পাদনা")}</Button>
          : role === "ADM" && d.status === "review" ? <><Button variant="secondary" onClick={() => setAsk(true)}><MessageSquareWarning className="h-4 w-4" />{tx("Request changes", "পরিবর্তন চান")}</Button><Button onClick={() => save("published")}><Check className="h-4 w-4" />{tx("Approve & publish", "অনুমোদন ও প্রকাশ")}</Button></>
          : <><Button variant="secondary" onClick={() => save()}><Save className="h-4 w-4" />{tx("Save", "সংরক্ষণ")}</Button>{role === "ADM" ? <Button onClick={() => save("published")}><UploadCloud className="h-4 w-4" />{tx("Publish", "প্রকাশ")}</Button> : <Button onClick={() => save("review")}><Send className="h-4 w-4" />{d.status === "changes" ? tx("Submit again", "আবার জমা দিন") : tx("Submit for review", "পর্যালোচনায় জমা")}</Button>}</>)} />
      {d.status === "review" && <ApprovalTracker className="mb-5" state="waiting" reviewer={reviewer} outcome={tx("Published", "প্রকাশিত")} submittedAt={d.submittedAt} title={role === "ADM" ? tx("Waiting for your decision", "আপনার সিদ্ধান্তের অপেক্ষায়") : tx("Waiting for admin approval", "অ্যাডমিন অনুমোদনের অপেক্ষায়")} body={role === "ADM" ? tx("Approve to publish, or send it back with a note.", "প্রকাশ করতে অনুমোদন দিন, অথবা নোটসহ ফেরত পাঠান।") : tx("Locked while it is reviewed.", "পর্যালোচনার সময় লক থাকে।")} />}
      {d.status === "changes" && <ApprovalTracker className="mb-5" state="changes" reviewer={reviewer} submittedAt={d.submittedAt} note={d.reviewNote} title={tx("Admin asked for changes", "অ্যাডমিন পরিবর্তন চেয়েছেন")} body={tx("Fix the points below, then submit again.", "নিচের বিষয়গুলো ঠিক করে আবার জমা দিন।")} />}
      {live && <ApprovalTracker className="mb-5" state="approved" reviewer={reviewer} outcome={tx("Live", "চালু")} submittedAt={d.submittedAt ?? d.publishedAt ?? d.updatedAt} decidedAt={d.publishedAt ?? d.updatedAt} decidedBy={d.publishedBy} title={tx("Published and live", "প্রকাশিত ও চালু")} body={d.audience === "public" ? tx("Visible in the public help centre.", "পাবলিক হেল্প সেন্টারে দেখা যাচ্ছে।") : tx("Visible to signed-in members.", "সাইন-ইন সদস্যরা দেখতে পাচ্ছেন।")} />}
      <Dialog open={ask} onOpenChange={setAsk} title={tx("Request changes", "পরিবর্তন চান")} footer={<Button disabled={note.trim().length < 5} onClick={() => { setStatus("changes", { reviewNote: note.trim() }); if (d.submittedBy) notify(d.submittedBy, { en: "Changes requested on your article", bn: "আপনার নিবন্ধে পরিবর্তন চাওয়া হয়েছে" }, d.title, "system", `/app/content/articles/${a.id}`); setAsk(false); setNote(""); toast.success(tx("Sent back to the writer", "লেখকের কাছে ফেরত পাঠানো হয়েছে")); }}><Send className="h-4 w-4" />{tx("Send back", "ফেরত পাঠান")}</Button>}>
        <Field label={tx("What should be fixed?", "কী ঠিক করতে হবে?")} htmlFor="an"><Textarea id="an" rows={4} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      </Dialog>
      <Card className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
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
