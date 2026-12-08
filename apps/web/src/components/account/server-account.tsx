"use client";
import { useEffect, useState } from "react";
import { Server } from "lucide-react";
import { useI18n } from "@/i18n";
import { Card } from "@/components/ui/card";
import { ROLES } from "@/lib/rbac";
import { API_ENABLED, apiMe, apiSession, type ApiMe } from "@/services/api";

/** Shown after a real API sign-in: what the server itself says about this account (EP-008 GET /me). */
export function ServerAccount() {
  const { tx, L } = useI18n();
  const [me, setMe] = useState<ApiMe | null>(null);
  const [state, setState] = useState<"none" | "local" | "loading" | "ok" | "expired">("none");

  useEffect(() => {
    if (!apiSession()) {
      // Persona/password sign-in stays in this browser only; tell the user how to reach the real server.
      if (API_ENABLED) setState("local");
      return;
    }
    setState("loading");
    apiMe()
      .then((m) => {
        setMe(m);
        setState("ok");
      })
      .catch(() => setState("expired"));
  }, []);

  if (state === "none") return null;
  return (
    <Card className="mb-4 border-brand-500/30 p-4" data-testid="server-account">
      <p className="flex items-center gap-2 text-[14px] font-semibold text-ink-900">
        <Server className="h-4 w-4 text-brand-600" />
        {tx("Server account (live API, DEMO data)", "সার্ভার অ্যাকাউন্ট (লাইভ এপিআই, ডেমো ডেটা)")}
      </p>
      {state === "local" && (
        <p className="mt-2 text-[13px] text-ink-600" data-testid="server-account-local">
          {tx(
            "You signed in with a sample persona or password, which stays in this browser. To sign in on the real server: sign out, open Sign in, choose the Mobile OTP tab, enter your number and the code shown in the DEMO box.",
            "আপনি নমুনা পারসোনা বা পাসওয়ার্ড দিয়ে সাইন ইন করেছেন, যা শুধু এই ব্রাউজারে থাকে। আসল সার্ভারে সাইন ইন করতে: সাইন আউট করুন, সাইন ইন খুলুন, মোবাইল ওটিপি ট্যাব বেছে নিন, নম্বর দিন এবং ডেমো বক্সে দেখানো কোড দিন।",
          )}
        </p>
      )}
      {state === "loading" && <p className="mt-2 text-[13px] text-ink-500">{tx("Checking with the server…", "সার্ভারে যাচাই হচ্ছে…")}</p>}
      {state === "expired" && <p className="mt-2 text-[13px] text-ink-500">{tx("The server session has ended. Sign in again with Mobile OTP.", "সার্ভার সেশন শেষ হয়েছে। মোবাইল ওটিপি দিয়ে আবার সাইন ইন করুন।")}</p>}
      {me && (
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
          <dt className="text-ink-500">{tx("Name", "নাম")}</dt>
          <dd className="min-w-0 truncate">{me.user.displayName}</dd>
          <dt className="text-ink-500">{tx("Mobile", "মোবাইল")}</dt>
          <dd className="tabular">{me.user.phoneNumber}</dd>
          <dt className="text-ink-500">{tx("Active role", "সক্রিয় ভূমিকা")}</dt>
          <dd>{me.activeRole ? L(ROLES[me.activeRole].name) : "—"}</dd>
          <dt className="text-ink-500">{tx("Roles on the server", "সার্ভারে ভূমিকা")}</dt>
          <dd className="min-w-0">{me.roles.map((r) => `${L(ROLES[r.role].name)}${r.orgName ? ` · ${r.orgName}` : ""}`).join(", ")}</dd>
          <dt className="text-ink-500">{tx("Permissions", "অনুমতি")}</dt>
          <dd>{tx(`${me.permissions.length} (proposed matrix, not approved)`, `${me.permissions.length}টি (প্রস্তাবিত, অনুমোদিত নয়)`)}</dd>
        </dl>
      )}
    </Card>
  );
}
