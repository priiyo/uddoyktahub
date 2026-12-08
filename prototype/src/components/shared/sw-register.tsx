"use client";
import { useEffect } from "react";

/** Registers the service worker (installable PWA, offline fallback). Production only, so dev reloads stay fresh. */
export function SwRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
