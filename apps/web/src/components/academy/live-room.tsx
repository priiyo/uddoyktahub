"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ExternalLink, Hand, Mic, MicOff, MonitorUp, PhoneOff, Send, Video, VideoOff } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty";
import { toast } from "@/components/ui/toast";
import { VideoPicker } from "@/components/academy/lesson-media";
import { PROVIDERS, attachRecording, endLive, startLive } from "@/services/live";
import type { LessonVideo } from "@/data/types";

const initials = (n: string) => n.split(" ").map((x) => x[0]).slice(0, 2).join("");

function Tile({ name, hue, big, talking, muted, label }: { name: string; hue: number; big?: boolean; talking?: boolean; muted?: boolean; label?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={`relative flex items-center justify-center overflow-hidden rounded-2xl ${big ? "aspect-video" : "aspect-[4/3]"}`} style={{ background: `linear-gradient(150deg, hsl(${hue} 30% 22%), hsl(${(hue + 30) % 360} 35% 14%))` }}>
      <span className="relative flex items-center justify-center">
        {talking && !reduce && <motion.span className="absolute rounded-full border-2 border-lime-300" style={{ width: big ? 120 : 64, height: big ? 120 : 64 }} animate={{ scale: [1, 1.18, 1], opacity: [0.8, 0.2, 0.8] }} transition={{ duration: 1.4, repeat: Infinity }} />}
        <span className={`flex items-center justify-center rounded-full font-semibold text-white ${big ? "h-24 w-24 text-[30px]" : "h-12 w-12 text-[15px]"}`} style={{ background: `hsl(${hue} 40% 38%)` }}>{initials(name)}</span>
      </span>
      <span className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-md bg-night-900/70 px-2 py-0.5 text-[11.5px] text-white">
        {muted ? <MicOff className="h-3 w-3 text-[#ff8a7a]" /> : (
          <span className="flex h-3 items-end gap-[2px]" aria-hidden>{[0, 1, 2].map((k) => <motion.span key={k} className="w-[3px] rounded-full bg-lime-300" animate={talking && !reduce ? { height: [3, 11, 5, 9, 3] } : { height: 3 }} transition={{ duration: 0.9, repeat: Infinity, delay: k * 0.15 }} />)}</span>
        )}
        {name}{label && <span className="text-white/55">· {label}</span>}
      </span>
    </div>
  );
}

/** Sample live classroom. Trainers start and end the class and can attach the recording; learners join. DEMO only. */
export function LiveRoom({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const { tx, L, dateTime } = useI18n();
  const { user } = useSession();
  const st = useApp();
  const router = useRouter();
  const c = st.courses.find((x) => x.id === courseId);
  const l = c?.modules.flatMap((m) => m.lessons).find((x) => x.id === lessonId);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [hand, setHand] = useState(false);
  const [msg, setMsg] = useState("");
  const [chat, setChat] = useState<{ who: string; text: string }[]>([]);
  const [rec, setRec] = useState(false);
  const [video, setVideo] = useState<LessonVideo | undefined>();
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  if (!user) return null;
  if (!c || !l) return <EmptyState title={tx("Class not found", "ক্লাস পাওয়া যায়নি")} />;
  const live = l.live;
  const host = user.id === c.trainerId;
  const trainer = st.users.find((u) => u.id === c.trainerId);
  const learners = st.enrollments.filter((e) => e.courseId === c.id && e.status === "active").map((e) => st.users.find((u) => u.id === e.userId)).filter(Boolean).slice(0, 6) as typeof st.users;
  const isLive = live?.status === "live";
  const ended = live?.status === "ended" || l.kind === "video";
  const secs = isLive && live?.startedAt ? Math.floor((Date.now() - new Date(live.startedAt).getTime()) / 1000) : 0;
  const clock = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  const startsIn = live ? Math.round((new Date(live.at).getTime() - Date.now()) / 60000) : 0;
  const sample = [
    { who: learners[0]?.name ?? "Learner", text: tx("Assalamu alaikum! Can everyone hear the trainer?", "আসসালামু আলাইকুম! সবাই কি শুনতে পাচ্ছেন?") },
    { who: learners[1]?.name ?? "Learner", text: tx("Yes, clear. Will the slides be shared?", "হ্যাঁ, পরিষ্কার। স্লাইড কি শেয়ার করা হবে?") },
  ];
  const messages = isLive ? [...sample, ...chat] : chat;

  return (
    <div className="rounded-[24px] bg-[#0b1f1b] p-4 text-white sm:p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Link href={host ? "/app/train" : `/app/learn/${c.id}/${l.id}`} className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-white/15" aria-label={tx("Back", "ফিরে যান")}><ArrowLeft className="h-4 w-4" /></Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] text-white/55">{L(c.title)}</p>
            <p className="truncate text-[16px] font-semibold">{L(l.title)}</p>
          </div>
          {isLive ? <span className="flex items-center gap-2 rounded-full bg-[#e5484d] px-3 py-1 text-[12px] font-bold"><motion.span className="h-2 w-2 rounded-full bg-white" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.2, repeat: Infinity }} />LIVE <span className="font-medium tabular">{clock}</span></span>
            : <span className="rounded-full bg-white/10 px-3 py-1 text-[12px] text-white/70">{ended ? tx("Class ended", "ক্লাস শেষ") : tx("Not started", "শুরু হয়নি")}</span>}
          <span className="rounded-full bg-lime-300 px-2.5 py-1 text-[10.5px] font-bold text-night-900">DEMO</span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-3">
            <div className="relative">
              <Tile big name={host ? `${user.name} (${tx("you", "আপনি")})` : trainer?.name ?? "Trainer"} hue={trainer?.avatarHue ?? 160} talking={isLive && (host ? mic : true)} muted={host && !mic} label={tx("Trainer", "প্রশিক্ষক")} />
              {!host && cam && isLive && <div className="absolute right-3 bottom-3 w-28 sm:w-36"><Tile name={tx("You", "আপনি")} hue={user.avatarHue ?? 200} muted={!mic} /></div>}
              {!isLive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-night-900/75 p-6 text-center backdrop-blur-sm">
                  {ended ? <>
                    <p className="text-[18px] font-semibold">{tx("This class has ended", "এই ক্লাস শেষ হয়েছে")}</p>
                    {host && l.kind === "live" ? <Button variant="lime" onClick={() => setRec(true)}>{tx("Attach the recording", "রেকর্ডিং যোগ করুন")}</Button>
                      : <Link href={`/app/learn/${c.id}/${l.id}`}><Button variant="lime">{l.kind === "video" ? tx("Watch the recording", "রেকর্ডিং দেখুন") : tx("Back to the lesson", "পাঠে ফিরে যান")}</Button></Link>}
                  </> : host ? <>
                    <p className="text-[18px] font-semibold">{tx("Ready when you are", "আপনি প্রস্তুত হলে শুরু করুন")}</p>
                    <p className="text-[13px] text-white/60">{live ? `${dateTime(live.at)} · ${tx(`${learners.length} learners will be notified`, `${learners.length} জন শিক্ষার্থী নোটিফিকেশন পাবেন`)}` : ""}</p>
                    <Button variant="lime" size="lg" onClick={() => { startLive(c.id, l.id); toast.success(tx("You are live", "আপনি লাইভে আছেন"), tx("Learners were notified (DEMO).", "শিক্ষার্থীদের জানানো হয়েছে (ডেমো)।")); }}>{tx("Go live", "লাইভ শুরু")}</Button>
                  </> : <>
                    <p className="text-[18px] font-semibold">{tx("Waiting for the trainer to start", "প্রশিক্ষকের শুরু করার অপেক্ষা")}</p>
                    <p className="text-[13px] text-white/60">{live ? (startsIn > 0 ? tx(`Starts in ${startsIn} min · ${dateTime(live.at)}`, `${startsIn} মিনিট পরে শুরু · ${dateTime(live.at)}`) : tx("Should start any moment", "যেকোনো সময় শুরু হবে")) : ""}</p>
                    <p className="text-[11.5px] text-white/40">{tx("Tip: sign in as Tanvir (trainer) in another tab to start it.", "টিপ: অন্য ট্যাবে তানভীর (প্রশিক্ষক) হিসেবে ঢুকে শুরু করুন।")}</p>
                  </>}
                </div>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {learners.map((u, i) => <Tile key={u.id} name={u.name.split(" ")[0]} hue={u.avatarHue ?? 160} muted={i % 3 !== 0} talking={isLive && i === 0} />)}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-white/[0.05] p-3">
              <button onClick={() => setMic(!mic)} aria-pressed={!mic} className={`flex h-11 w-11 items-center justify-center rounded-full ${mic ? "bg-white/10 hover:bg-white/15" : "bg-[#e5484d]"}`} aria-label={mic ? tx("Mute", "মিউট") : tx("Unmute", "আনমিউট")}>{mic ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}</button>
              <button onClick={() => setCam(!cam)} aria-pressed={!cam} className={`flex h-11 w-11 items-center justify-center rounded-full ${cam ? "bg-white/10 hover:bg-white/15" : "bg-[#e5484d]"}`} aria-label={tx("Camera", "ক্যামেরা")}>{cam ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}</button>
              {host ? <button onClick={() => toast.info(tx("Screen sharing is simulated", "স্ক্রিন শেয়ার সিমুলেটেড"))} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/15" aria-label={tx("Share screen", "স্ক্রিন শেয়ার")}><MonitorUp className="h-5 w-5" /></button>
                : <button onClick={() => setHand(!hand)} aria-pressed={hand} className={`flex h-11 w-11 items-center justify-center rounded-full ${hand ? "bg-lime-300 text-night-900" : "bg-white/10 hover:bg-white/15"}`} aria-label={tx("Raise hand", "হাত তুলুন")}><Hand className="h-5 w-5" /></button>}
              {live?.link && <a href={live.link} target="_blank" rel="noreferrer" className="flex h-11 items-center gap-1.5 rounded-full bg-white/10 px-4 text-[13px] hover:bg-white/15"><ExternalLink className="h-4 w-4" />{tx(`Open in ${PROVIDERS[live.provider]}`, `${PROVIDERS[live.provider]}-এ খুলুন`)}</a>}
              {host ? <button disabled={!isLive} onClick={() => { endLive(c.id, l.id); setRec(true); }} className="flex h-11 items-center gap-1.5 rounded-full bg-[#e5484d] px-4 text-[13px] font-semibold disabled:opacity-40"><PhoneOff className="h-4 w-4" />{tx("End class", "ক্লাস শেষ")}</button>
                : <button onClick={() => router.push(`/app/learn/${c.id}/${l.id}`)} className="flex h-11 items-center gap-1.5 rounded-full bg-[#e5484d] px-4 text-[13px] font-semibold"><PhoneOff className="h-4 w-4" />{tx("Leave", "বের হন")}</button>}
            </div>
          </div>

          <div className="flex min-h-[260px] flex-col rounded-2xl bg-white/[0.05] p-3 lg:max-h-[620px]">
            <p className="px-1 pb-2 text-[13px] font-semibold">{tx("Class chat", "ক্লাস চ্যাট")}</p>
            <div className="flex-1 space-y-2 overflow-y-auto">
              {messages.length === 0 && <p className="px-1 text-[12.5px] text-white/45">{tx("Messages appear here during the class.", "ক্লাস চলাকালে বার্তা এখানে দেখাবে।")}</p>}
              <AnimatePresence initial={false}>
                {messages.map((m, i) => <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl bg-white/[0.06] px-3 py-2"><p className="text-[11px] text-lime-300">{m.who}</p><p className="text-[13px] text-white/85">{m.text}</p></motion.div>)}
              </AnimatePresence>
            </div>
            <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!msg.trim()) return; setChat([...chat, { who: user.name, text: msg.trim() }]); setMsg(""); }}>
              <input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={tx("Write a message", "বার্তা লিখুন")} aria-label={tx("Message", "বার্তা")} className="h-10 min-w-0 flex-1 rounded-xl bg-white/10 px-3 text-[13px] text-white placeholder:text-white/40 focus:ring-2 focus:ring-lime-300/50 focus:outline-none" />
              <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-300 text-night-900" aria-label={tx("Send", "পাঠান")}><Send className="h-4 w-4" /></button>
            </form>
          </div>
        </div>
        <p className="mt-4 text-center text-[11.5px] text-white/40">{tx("DEMO room: no real audio, video or recording. A real build would hand off to the meeting link above.", "ডেমো রুম: আসল অডিও, ভিডিও বা রেকর্ডিং নেই। আসল সংস্করণে উপরের মিটিং লিংকে যাবে।")}</p>
      </div>

      <Dialog open={rec} onOpenChange={setRec} title={tx("Attach the class recording", "ক্লাসের রেকর্ডিং যোগ করুন")} description={tx("Learners who missed it can watch it as a video lesson.", "যারা মিস করেছেন তারা ভিডিও পাঠ হিসেবে দেখতে পারবেন।")}
        footer={<><Button variant="ghost" onClick={() => setRec(false)}>{tx("Later", "পরে")}</Button><Button disabled={!video} onClick={() => { attachRecording(c.id, l.id, video!); setRec(false); toast.success(tx("Recording added as a video lesson", "রেকর্ডিং ভিডিও পাঠ হিসেবে যোগ হয়েছে")); router.push(`/app/learn/${c.id}/${l.id}`); }}>{tx("Publish recording", "রেকর্ডিং প্রকাশ")}</Button></>}>
        <VideoPicker hue={c.hue} value={video} onChange={setVideo} />
      </Dialog>
    </div>
  );
}
