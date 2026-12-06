"use client";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
/** Q-08 is a dialog on the order page; this route opens it. */
export default function CancelRoute() { const { orderId } = useParams<{ orderId: string }>(); const r = useRouter(); useEffect(() => { r.replace(`/app/orders/${orderId}?cancel=1`); }, [r, orderId]); return null; }
