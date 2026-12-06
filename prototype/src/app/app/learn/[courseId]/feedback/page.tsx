"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "motion/react";
import { Star } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { CourseFrame } from "@/components/academy/course-frame";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { cn, uid } from "@/lib/utils";

/** L-07 Course feedback (FR-LMS-014 satisfaction). */
export default function FeedbackPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const { tx, date } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const mine = st.courseFeedback.find((f) => f.userId === user?.id && f.courseId === courseId);
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState(mine?.text ?? "");
  const labels = [tx("Poor", "খারাপ"), tx("Fair", "মোটামুটি"), tx("Good", "ভালো"), tx("Very good", "খুব ভালো"), tx("Excellent", "চমৎকার")];
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !rating) return;
    if (mine) st.patch("courseFeedback", mine.id, { rating, text, at: new Date().toISOString() });
    else st.add("courseFeedback", { id: uid("fb"), userId: user.id, courseId, rating, text, at: new Date().toISOString() });
    audit("course.feedback", "course", courseId, { detail: `${rating}★` });
    toast.success(tx("Thanks for your feedback", "মতামতের জন্য ধন্যবাদ"));
  }
  return (
    <CourseFrame courseId={courseId} active="feedback">
      {() => (
        <div className="space-y-5">
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-ink-900">{tx("How was this course?", "কোর্সটি কেমন লাগল?")}</h1>
          <Card className="p-6">
            <form onSubmit={save} className="space-y-5">
              <div>
                <div className="flex gap-1" role="radiogroup" aria-label={tx("Rating", "রেটিং")} onMouseLeave={() => setHover(0)}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <motion.button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={labels[n - 1]} whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)} className="p-1">
                      <Star className={cn("h-8 w-8 transition-colors", (hover || rating) >= n ? "fill-gold-400 text-gold-400" : "text-ink-200")} />
                    </motion.button>
                  ))}
                </div>
                <p className="mt-1 h-5 text-[13px] font-medium text-ink-600">{(hover || rating) ? labels[(hover || rating) - 1] : ""}</p>
              </div>
              <Field label={tx("What should the trainer keep or change?", "প্রশিক্ষক কী রাখবেন বা বদলাবেন?")} optional={tx("optional", "ঐচ্ছিক")} htmlFor="fb"><Textarea id="fb" rows={4} value={text} onChange={(e) => setText(e.target.value)} /></Field>
              <div className="flex items-center justify-between"><span className="text-[12px] text-ink-400">{mine ? tx(`Last saved ${date(mine.at)}`, `সর্বশেষ সংরক্ষণ ${date(mine.at)}`) : ""}</span><Button type="submit" disabled={!rating}>{mine ? tx("Update feedback", "মতামত হালনাগাদ") : tx("Send feedback", "মতামত পাঠান")}</Button></div>
            </form>
          </Card>
        </div>
      )}
    </CourseFrame>
  );
}
