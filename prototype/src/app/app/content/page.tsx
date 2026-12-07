"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Eye, FilePlus2, Library, Newspaper, Plus, Send } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { DashHeader } from "@/components/shared/dashboard";
import { StatCard } from "@/components/shared/stat";
import { Stagger } from "@/components/shared/motion";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { lessonsOf } from "@/services/academy";
import { uid, daysFromNow } from "@/lib/utils";

/** D16 Content & Knowledge: courses, resources, knowledge base, publishing. */
export default function ContentHome() {
  const { tx, L, num, date, dec } = useI18n();
  const { user, role } = useSession();
  const st = useApp();
  const router = useRouter();
  const [tab, setTab] = useState<"courses" | "kb">("courses");
  const courses = st.courses.filter((c) => role !== "TRN" || c.trainerId === user?.id);
  const canPublish = role === "ADM";
  function newCourse() {
    const id = uid("c");
    st.add("courses", { id, slug: id, title: { en: "Untitled course", bn: "শিরোনামহীন কোর্স" }, summary: { en: "", bn: "" }, category: "business", level: "beginner", language: "both", hours: 1, price: 0, trainerId: user!.id, hue: 170, rating: 0, learners: 0, outcomes: [], modules: [{ id: `${id}-m1`, title: { en: "Module 1", bn: "মডিউল ১" }, lessons: [{ id: `${id}-m1-l1`, title: { en: "Welcome", bn: "স্বাগতম" }, kind: "video", minutes: 5 }] }], status: "draft", version: 0, updatedAt: new Date().toISOString() });
    audit("course.create", "course", id);
    router.push(`/app/content/courses/${id}/edit`);
  }
  function newArticle() {
    const id = uid("kb");
    st.add("articles", { id, slug: id, title: { en: "New article", bn: "নতুন নিবন্ধ" }, body: { en: "", bn: "" }, category: "resources", audience: "members", status: "draft", updatedAt: new Date().toISOString(), views: 0, helpful: 0 });
    router.push(`/app/content/articles/${id}`);
  }
  return (
    <div>
      <DashHeader id="D16" subtitle={tx("Courses, resources and help articles, with a review step before anything is published.", "কোর্স, রিসোর্স ও সহায়তা নিবন্ধ; প্রকাশের আগে পর্যালোচনা ধাপসহ।")}
        actions={<><Button variant="secondary" onClick={newArticle}><Newspaper className="h-4 w-4" />{tx("New article", "নতুন নিবন্ধ")}</Button><Button onClick={newCourse}><Plus className="h-4 w-4" />{tx("New course", "নতুন কোর্স")}</Button></>} />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={tx("Published courses", "প্রকাশিত কোর্স")} value={courses.filter((c) => c.status === "published").length} format={num} icon={<BookOpen />} />
        <StatCard label={tx("In review", "পর্যালোচনায়")} value={courses.filter((c) => c.status === "review").length + st.articles.filter((a) => a.status === "review").length} format={num} icon={<Send />} tone="#9a5b00" />
        <StatCard label={tx("Help & resource articles", "সহায়তা ও রিসোর্স নিবন্ধ")} value={st.articles.length} format={num} icon={<Library />} tone="#2563a8" />
        <StatCard label={tx("Article views (30 days)", "নিবন্ধ দেখা (৩০ দিন)")} value={st.articles.reduce((a, x) => a + x.views, 0)} format={num} icon={<Eye />} tone="#6b4ab0" demo />
      </Stagger>
      <div className="mt-6"><Tabs id="ct" value={tab} onChange={setTab} tabs={[{ value: "courses", label: tx("Courses", "কোর্স"), count: courses.length }, { value: "kb", label: tx("Knowledge base & resources", "জ্ঞানভান্ডার ও রিসোর্স"), count: st.articles.length }]} /></div>
      <div className="mt-4">
        {tab === "courses" ? (
          <DataTable rows={courses} search={(c) => `${c.title.en} ${c.title.bn}`} onRowClick={(c) => router.push(`/app/content/courses/${c.id}/edit`)} exportName="courses"
            filters={[{ key: "st", label: tx("Status", "অবস্থা"), options: ["published", "review", "changes", "draft"].map((v) => ({ value: v, label: v })), test: (r, v) => r.status === v }]}
            columns={[
              { key: "t", header: tx("Course", "কোর্স"), cell: (c) => <span className="font-medium text-ink-900">{L(c.title)}</span>, sort: (c) => c.title.en },
              { key: "l", header: tx("Lessons", "পাঠ"), cell: (c) => num(lessonsOf(c).length), align: "right", hideOnMobile: true },
              { key: "lr", header: tx("Learners", "শিক্ষার্থী"), cell: (c) => num(c.learners), sort: (c) => c.learners, align: "right" },
              { key: "r", header: tx("Rating", "রেটিং"), cell: (c) => (c.rating ? dec(c.rating) : "—"), align: "right", hideOnMobile: true },
              { key: "v", header: tx("Version", "সংস্করণ"), cell: (c) => <Link onClick={(e) => e.stopPropagation()} href={`/app/content/courses/${c.id}/versions`} className="text-brand-700 hover:underline">v{num(c.version)}</Link> },
              { key: "u", header: tx("Updated", "হালনাগাদ"), cell: (c) => date(c.updatedAt), sort: (c) => c.updatedAt, hideOnMobile: true },
              { key: "s", header: tx("Status", "অবস্থা"), cell: (c) => <StatusBadge status={c.status} /> },
            ]} />
        ) : (
          <DataTable rows={st.articles} search={(a) => `${a.title.en} ${a.title.bn}`} onRowClick={(a) => router.push(`/app/content/articles/${a.id}`)}
            filters={[{ key: "c", label: tx("Category", "বিভাগ"), options: ["getting-started", "learning", "selling", "buying", "payments", "account", "resources"].map((v) => ({ value: v, label: v })), test: (r, v) => r.category === v }]}
            columns={[
              { key: "t", header: tx("Article", "নিবন্ধ"), cell: (a) => <span className="font-medium text-ink-900">{L(a.title)}</span> },
              { key: "c", header: tx("Category", "বিভাগ"), cell: (a) => a.category, hideOnMobile: true },
              { key: "a", header: tx("Audience", "পাঠক"), cell: (a) => (a.audience === "public" ? tx("Public help centre", "পাবলিক হেল্প সেন্টার") : tx("Members only", "শুধু সদস্য")), hideOnMobile: true },
              { key: "v", header: tx("Views", "দেখা"), cell: (a) => num(a.views), sort: (a) => a.views, align: "right" },
              { key: "s", header: tx("Status", "অবস্থা"), cell: (a) => <StatusBadge status={a.status} /> },
            ]} />
        )}
      </div>
      {!canPublish && <p className="mt-3 text-[12px] text-ink-500">{tx("Trainers submit for review; an administrator publishes (proposed permission, pending AP-08).", "প্রশিক্ষক পর্যালোচনায় জমা দেন; অ্যাডমিন প্রকাশ করেন (প্রস্তাবিত অনুমতি, AP-08 বাকি)।")}</p>}
    </div>
  );
}
