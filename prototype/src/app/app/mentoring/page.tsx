"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export default function MentoringIndex() { const r = useRouter(); useEffect(() => { r.replace("/app/mentoring/sessions"); }, [r]); return null; }
