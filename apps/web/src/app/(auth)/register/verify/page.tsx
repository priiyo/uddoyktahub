"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
/** P-11: verification is the last step of the registration flow; deep links land there. */
export default function VerifyRedirect() {
  const r = useRouter();
  useEffect(() => r.replace("/register"), [r]);
  return null;
}
