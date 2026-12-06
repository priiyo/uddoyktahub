"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Switch } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { saveCategory } from "@/services/admin";

/** X-05 Marketplace and course taxonomy (FR-MKT-002, FR-ADM-003). */
export default function Taxonomy() {
  const { tx, L, num } = useI18n();
  const st = useApp();
  const [n, setN] = useState({ en: "", bn: "" });
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={tx("Categories", "ক্যাটাগরি")} subtitle={tx("Categories sellers pick from. Hiding one keeps existing listings but stops new ones.", "বিক্রেতারা যেখান থেকে বাছেন। লুকালে পুরোনো লিস্টিং থাকে, নতুন বন্ধ হয়।")} />
      <Card className="divide-y divide-line">
        {st.categories.map((c) => (
          <div key={c.id} className="grid items-center gap-3 px-5 py-3 sm:grid-cols-[1fr_1fr_90px_60px]">
            <Input aria-label={tx("Name in English", "ইংরেজি নাম")} defaultValue={c.name.en} onBlur={(e) => e.target.value !== c.name.en && (saveCategory({ id: c.id, name: { ...c.name, en: e.target.value } }), toast.success(tx("Saved", "সংরক্ষিত")))} />
            <Input aria-label={tx("Name in Bangla", "বাংলা নাম")} defaultValue={c.name.bn} onBlur={(e) => e.target.value !== c.name.bn && (saveCategory({ id: c.id, name: { ...c.name, bn: e.target.value } }), toast.success(tx("Saved", "সংরক্ষিত")))} />
            <span className="text-[12.5px] text-ink-500">{tx(`${st.listings.filter((l) => l.category === c.id).length} listings`, `${num(st.listings.filter((l) => l.category === c.id).length)}টি লিস্টিং`)}</span>
            <Switch checked={c.active} onChange={(v) => saveCategory({ id: c.id, active: v })} label={tx(`${L(c.name)} visible`, `${L(c.name)} দৃশ্যমান`)} />
          </div>
        ))}
      </Card>
      <Card className="mt-4 flex flex-wrap items-end gap-3 p-5">
        <Field label={tx("New category (English)", "নতুন ক্যাটাগরি (ইংরেজি)")} className="min-w-[200px] flex-1"><Input value={n.en} onChange={(e) => setN({ ...n, en: e.target.value })} /></Field>
        <Field label={tx("Bangla", "বাংলা")} className="min-w-[200px] flex-1"><Input value={n.bn} onChange={(e) => setN({ ...n, bn: e.target.value })} /></Field>
        <Button disabled={n.en.trim().length < 3 || n.bn.trim().length < 2} onClick={() => { saveCategory({ name: { en: n.en.trim(), bn: n.bn.trim() } }); setN({ en: "", bn: "" }); toast.success(tx("Category added", "ক্যাটাগরি যোগ হয়েছে")); }}><Plus className="h-4 w-4" />{tx("Add", "যোগ")}</Button>
      </Card>
    </div>
  );
}
