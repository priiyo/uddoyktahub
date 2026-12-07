"use client";
import { useParams } from "next/navigation";
import { LiveRoom } from "@/components/academy/live-room";

/** Sample live class room (DEMO: no real audio or video). */
export default function LivePage() {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>();
  return <LiveRoom courseId={courseId} lessonId={lessonId} />;
}
