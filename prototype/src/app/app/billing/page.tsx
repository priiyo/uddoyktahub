"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export default function BillingIndex() { const r = useRouter(); useEffect(() => { r.replace("/app/billing/invoices"); }, [r]); return null; }
