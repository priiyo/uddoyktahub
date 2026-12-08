"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export default function OrgIndex() { const r = useRouter(); useEffect(() => { r.replace("/app/org/profile"); }, [r]); return null; }
