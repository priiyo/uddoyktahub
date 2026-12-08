"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Send } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, RadioCards, Select, Textarea } from "@/components/ui/form";
import { Stepper } from "@/components/shared/timeline";
import { FileDrop } from "@/components/shared/file-drop";
import { SimNotice } from "@/components/ui/demo";
import { toast } from "@/components/ui/toast";
import { createRfq } from "@/services/market";
import { DISTRICTS } from "@/data/seed/people";
import { daysFromNow } from "@/lib/utils";

/** Q-01 Create RFQ (FR-ORD-001; pending AP-15, working assumption). */
export default function NewRfq() {
  const { tx, L, bdt } = useI18n();
  const { user, org } = useSession();
  const st = useApp();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ title: "", category: "design", description: "", budgetMin: "", budgetMax: "", days: "10", district: user?.district ?? "Dhaka", visibility: "public" as "public" | "invited", invited: [] as string[], attachments: [] as string[] });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const sellers = Array.from(new Set(st.listings.filter((l) => l.category === f.category && l.status === "published").map((l) => l.sellerId)));
  function validate(s: number) {
    const e: Record<string, string> = {};
    if (s === 0) { if (f.title.trim().length < 6) e.title = tx("Add a clear title (6+ characters)", "স্পষ্ট শিরোনাম দিন (৬+ অক্ষর)"); if (f.description.trim().length < 20) e.description = tx("Describe the work (20+ characters)", "কাজের বিবরণ দিন (২০+ অক্ষর)"); }
    if (s === 1) { const a = Number(f.budgetMin), b = Number(f.budgetMax); if (!a || !b) e.budget = tx("Enter both amounts", "দুটি পরিমাণই দিন"); else if (a < 0 || b < 0) e.budget = tx("Amounts must be positive", "পরিমাণ ধনাত্মক হতে হবে"); else if (a > b) e.budget = tx("Minimum is above maximum", "সর্বনিম্ন সর্বোচ্চের চেয়ে বেশি"); if (!Number(f.days) || Number(f.days) < 2) e.days = tx("At least 2 days", "অন্তত ২ দিন"); }
    if (s === 2 && f.visibility === "invited" && f.invited.length === 0) e.invited = tx("Invite at least one seller", "অন্তত একজন বিক্রেতাকে আমন্ত্রণ দিন");
    setErr(e);
    return Object.keys(e).length === 0;
  }
  async function submit(publish: boolean) {
    if (publish && !validate(2)) return;
    setBusy(true);
    const r = await createRfq({ buyerId: user!.id, orgId: org?.id ?? "o_platform", title: f.title.trim(), category: f.category, description: f.description.trim(), budgetMin: Number(f.budgetMin) || 0, budgetMax: Number(f.budgetMax) || 0, deadline: daysFromNow(Number(f.days) || 10), district: f.district, visibility: f.visibility, invited: f.invited, attachments: f.attachments }, publish);
    setBusy(false);
    toast.success(publish ? tx("RFQ published", "আরএফকিউ প্রকাশিত") : tx("Draft saved", "খসড়া সংরক্ষিত"), publish ? tx("Matching sellers were notified.", "মানানসই বিক্রেতাদের জানানো হয়েছে।") : undefined);
    router.push(`/app/buy/rfqs/${r.id}`);
  }
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader crumbs={[{ label: tx("RFQs", "আরএফকিউ"), href: "/app/buy/rfqs" }, { label: tx("New", "নতুন") }]} title={tx("Request quotations", "কোটেশন অনুরোধ")} />
      <SimNotice tone="info" className="mb-4">{tx("Working assumption pending AP-15.", "AP-15 বাকি থাকা কার্যকর অনুমান।")}</SimNotice>
      <Stepper steps={[tx("What you need", "কী দরকার"), tx("Budget & timing", "বাজেট ও সময়"), tx("Who can quote", "কে কোট দেবে")]} current={step} />
      <Card className="mt-5 p-6">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-4">
            {step === 0 && <>
              <Field label={tx("Title", "শিরোনাম")} required error={err.title}><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder={tx("e.g. Eid gift hampers for 120 staff", "যেমন ১২০ কর্মীর জন্য ঈদ গিফট হ্যাম্পার")} /></Field>
              <Field label={tx("Category", "বিভাগ")}><Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value, invited: [] })}>{st.categories.filter((c) => c.active).map((c) => <option key={c.id} value={c.id}>{L(c.name)}</option>)}</Select></Field>
              <Field label={tx("Description", "বিবরণ")} required error={err.description}><Textarea rows={5} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
              <Field label={tx("Attachments", "সংযুক্তি")} optional={tx("optional", "ঐচ্ছিক")}><FileDrop compact onDone={(d) => setF({ ...f, attachments: [...f.attachments, d.name] })} />{f.attachments.map((a) => <p key={a} className="mt-1 text-[12.5px]">📎 {a}</p>)}</Field>
            </>}
            {step === 1 && <>
              <Field label={tx("Budget range (BDT)", "বাজেট সীমা (টাকা)")} required error={err.budget}><div className="flex items-center gap-2"><Input inputMode="numeric" placeholder={tx("Min", "সর্বনিম্ন")} value={f.budgetMin} onChange={(e) => setF({ ...f, budgetMin: e.target.value })} /><span className="text-ink-400">–</span><Input inputMode="numeric" placeholder={tx("Max", "সর্বোচ্চ")} value={f.budgetMax} onChange={(e) => setF({ ...f, budgetMax: e.target.value })} /></div>{Number(f.budgetMax) > 0 && <p className="mt-1 text-[12px] text-ink-500">{bdt(Number(f.budgetMin) || 0)} – {bdt(Number(f.budgetMax))}</p>}</Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Field label={tx("Quotes needed within (days)", "কোটেশনের সময় (দিন)")} error={err.days}><Input inputMode="numeric" value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })} /></Field><Field label={tx("Delivery district", "ডেলিভারি জেলা")}><Select value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })}>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</Select></Field></div>
            </>}
            {step === 2 && <>
              <RadioCards name="vis" value={f.visibility} onChange={(v) => setF({ ...f, visibility: v })} options={[{ value: "public", label: tx("Open to all verified sellers", "সব যাচাইকৃত বিক্রেতার জন্য খোলা"), description: tx(`${sellers.length} sellers in this category will be notified`, `এই বিভাগের ${sellers.length} জন বিক্রেতাকে জানানো হবে`) }, { value: "invited", label: tx("Invite specific sellers", "নির্দিষ্ট বিক্রেতাদের আমন্ত্রণ"), description: tx("Only invited sellers can see it", "শুধু আমন্ত্রিতরা দেখতে পারবেন") }]} />
              {f.visibility === "invited" && <Field label={tx("Sellers", "বিক্রেতা")} error={err.invited}><div className="space-y-2">{sellers.map((s) => { const u = st.users.find((x) => x.id === s)!; return <Checkbox key={s} checked={f.invited.includes(s)} onChange={(v) => setF({ ...f, invited: v ? [...f.invited, s] : f.invited.filter((x) => x !== s) })} label={u.name} description={u.district} />; })}{sellers.length === 0 && <p className="text-[13px] text-ink-500">{tx("No sellers in this category yet.", "এই বিভাগে এখনো বিক্রেতা নেই।")}</p>}</div></Field>}
            </>}
          </motion.div>
        </AnimatePresence>
        <div className="mt-6 flex flex-wrap justify-between gap-2">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft className="h-4 w-4" />{tx("Back", "পেছনে")}</Button>
          <div className="flex gap-2"><Button variant="secondary" loading={busy} onClick={() => submit(false)}>{tx("Save draft", "খসড়া সংরক্ষণ")}</Button>{step < 2 ? <Button onClick={() => validate(step) && setStep(step + 1)}>{tx("Continue", "এগিয়ে যান")}<ArrowRight className="h-4 w-4" /></Button> : <Button loading={busy} onClick={() => submit(true)}><Send className="h-4 w-4" />{tx("Publish RFQ", "আরএফকিউ প্রকাশ")}</Button>}</div>
        </div>
      </Card>
    </div>
  );
}
