"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export default function CheckoutIndex() { const r = useRouter(); useEffect(() => { r.replace("/app/orders"); }, [r]); return null; }
