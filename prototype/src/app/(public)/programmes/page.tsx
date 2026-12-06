"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Search, SlidersHorizontal } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { CourseCard } from "@/components/shared/cards";
import { Input, Select } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** P-02 public course & programme catalogue (FR-LMS-001/002). */
export default function Catalogue() {
  const { tx, num } = useI18n();
  const courses = useApp((s) => s.courses).filter((c) => c.status === "published");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [level, setLevel] = useState("");
  const [lang, setLang] = useState("");
  const [price, setPrice] = useState("");
  const [sort, setSort] = useState("popular");
  const cats = [
    ["business", tx("Business", "ব্যবসা")], ["marketing", tx("Marketing", "মার্কেটিং")], ["finance", tx("Finance", "অর্থ")], ["digital", tx("Digital & freelancing", "ডিজিটাল ও ফ্রিল্যান্সিং")], ["craft", tx("Craft & brand", "হস্তশিল্প ও ব্র্যান্ড")], ["agri", tx("Agri & food", "কৃষি ও খাদ্য")],
  ];
  const list = useMemo(() => {
    let r = courses.filter((c) => (!cat || c.category === cat) && (!level || c.level === level) && (!lang || c.language === lang || c.language === "both") && (!price || (price === "free" ? c.price === 0 : c.price > 0)));
    if (q) r = r.filter((c) => (c.title.en + c.title.bn + c.summary.en + c.summary.bn).toLowerCase().includes(q.toLowerCase()));
    return [...r].sort((a, b) => (sort === "popular" ? b.learners - a.learners : sort === "rating" ? b.rating - a.rating : a.price - b.price));
  }, [courses, q, cat, level, lang, price, sort]);
  const active = [cat, level, lang, price].filter(Boolean).length;
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
      <div className="max-w-2xl">
        <p className="text-[13px] font-semibold tracking-[0.08em] text-brand-600 uppercase">{tx("Academy", "একাডেমি")}</p>
        <h1 className="mt-2 text-[32px] font-semibold tracking-[-0.02em]">{tx("Courses & cohort programmes", "কোর্স ও ব্যাচ কর্মসূচি")}</h1>
        <p className="mt-2 text-[15px] text-ink-600">{tx("Practical, Bangla-first learning that ends in a real business offer.", "বাংলা-প্রথম ব্যবহারিক শিক্ষা, যার শেষে থাকে বাস্তব ব্যবসায়িক অফার।")}</p>
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        <button onClick={() => setCat("")} className={cn("rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors", !cat ? "border-ink-900 bg-ink-900 text-white" : "border-line bg-surface text-ink-700 hover:border-line-strong")}>{tx("All", "সব")}</button>
        {cats.map(([k, l]) => (
          <button key={k} onClick={() => setCat(cat === k ? "" : k)} className={cn("rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors", cat === k ? "border-ink-900 bg-ink-900 text-white" : "border-line bg-surface text-ink-700 hover:border-line-strong")}>{l}</button>
        ))}
      </div>
      <div className="mt-4 grid gap-2 rounded-lg border border-line bg-surface p-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Search courses", "কোর্স খুঁজুন")} leading={<Search className="h-4 w-4" />} aria-label={tx("Search courses", "কোর্স খুঁজুন")} />
        <Select value={level} onChange={(e) => setLevel(e.target.value)} aria-label={tx("Level", "স্তর")}><option value="">{tx("Any level", "যেকোনো স্তর")}</option><option value="beginner">{tx("Beginner", "প্রাথমিক")}</option><option value="intermediate">{tx("Intermediate", "মধ্যম")}</option><option value="advanced">{tx("Advanced", "উচ্চতর")}</option></Select>
        <Select value={lang} onChange={(e) => setLang(e.target.value)} aria-label={tx("Language", "ভাষা")}><option value="">{tx("Any language", "যেকোনো ভাষা")}</option><option value="bn">বাংলা</option><option value="en">English</option></Select>
        <Select value={price} onChange={(e) => setPrice(e.target.value)} aria-label={tx("Price", "মূল্য")}><option value="">{tx("Any price", "যেকোনো মূল্য")}</option><option value="free">{tx("Free", "বিনামূল্যে")}</option><option value="paid">{tx("Paid", "সশুল্ক")}</option></Select>
        <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={tx("Sort", "সাজান")}><option value="popular">{tx("Most popular", "সবচেয়ে জনপ্রিয়")}</option><option value="rating">{tx("Top rated", "সর্বোচ্চ রেটিং")}</option><option value="price">{tx("Lowest price", "সর্বনিম্ন মূল্য")}</option></Select>
      </div>
      <div className="mt-4 flex items-center justify-between text-[13px] text-ink-500">
        <span className="flex items-center gap-1.5"><SlidersHorizontal className="h-3.5 w-3.5" />{tx(`${list.length} courses`, `${num(list.length)}টি কোর্স`)}</span>
        {active > 0 && <Button size="xs" variant="ghost" onClick={() => { setCat(""); setLevel(""); setLang(""); setPrice(""); }}>{tx("Clear filters", "ফিল্টার মুছুন")}</Button>}
      </div>
      <motion.div layout className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {list.map((c) => (
            <motion.div key={c.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25 }}>
              <CourseCard c={c} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      {list.length === 0 && <EmptyState kind="search" title={tx("No courses match", "কোনো কোর্স মেলেনি")} body={tx("Try removing a filter.", "একটি ফিল্টার সরিয়ে দেখুন।")} />}
    </div>
  );
}
