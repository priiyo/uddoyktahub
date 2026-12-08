"use client";
import { useEffect, useState } from "react";
import { RefreshCw, Server } from "lucide-react";
import { useI18n } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";
import { apiActive, apiDashboard, apiEnsureRole, type ApiDashboard } from "@/services/api";
import { DASHBOARD_ROUTES, SERVER_LABELS_BN } from "./labels";

/**
 * Live tiles from the API (EP-132 GET /dashboards/{id}) on top of each D01-D20 dashboard, shown only after a real
 * server sign-in (Mobile OTP). The rest of the page still shows the in-browser DEMO data.
 */
export function ServerDashboard({ pathname }: { pathname: string }) {
  const id = DASHBOARD_ROUTES[pathname];
  const { role, org } = useSession();
  const { tx, num, bdt, lang } = useI18n();
  const [data, setData] = useState<ApiDashboard | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    if (!id || !apiActive()) return;
    setBusy(true);
    apiEnsureRole(role, org?.name.en)
      .then((ok) => (ok ? apiDashboard(id) : null))
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setBusy(false));
  };
  useEffect(load, [id, role, org?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data || !data.widgets.length) return null;
  const value = (v: number | string | null, unit?: string) => (typeof v !== "number" ? (v ?? "—") : unit === "BDT" ? bdt(v) : unit === "%" ? `${num(v)}%` : num(v));
  return (
    <section data-testid="server-dashboard" className="mb-5 rounded-lg border border-brand-500/25 bg-brand-50/40 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[13.5px] font-semibold text-ink-900">
          <Server className="h-4 w-4 text-brand-600" aria-hidden />
          {tx("Live from the server", "সার্ভার থেকে সরাসরি")}
          <span className="rounded-[5px] bg-gold-100 px-1.5 text-[10.5px] font-bold tracking-[0.06em] text-gold-700 ring-1 ring-inset ring-gold-200">DEMO</span>
        </p>
        <button onClick={load} className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-600 hover:text-ink-900" aria-label={tx("Refresh server numbers", "সার্ভারের সংখ্যা রিফ্রেশ করুন")}>
          <RefreshCw className={cn("h-3.5 w-3.5", busy && "animate-spin")} aria-hidden />
          {tx("Refresh", "রিফ্রেশ")}
        </button>
      </div>
      {data.note && <p className="mb-3 text-[12.5px] text-ink-600">{data.note}</p>}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {data.widgets.map((w) => (
          <div key={w.key} className="min-w-0 rounded-md border border-line bg-surface px-3 py-2.5" title={w.note}>
            <p className="truncate text-[11.5px] text-ink-500">{lang === "bn" ? (SERVER_LABELS_BN[w.label] ?? w.label) : w.label}</p>
            <p className="mt-0.5 text-[18px] font-semibold tabular-nums text-ink-900">{value(w.value, w.unit)}</p>
          </div>
        ))}
      </div>
      <p className="mt-2.5 text-[11.5px] text-ink-500">{tx("Counts come from the server's DEMO database; the cards below still use sample data in this browser.", "সংখ্যাগুলো সার্ভারের ডেমো ডেটাবেস থেকে; নিচের কার্ডগুলো এখনো এই ব্রাউজারের নমুনা ডেটা দেখায়।")}</p>
    </section>
  );
}
