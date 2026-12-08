"use client";
import { ServerDashboard } from "@/components/server/server-dashboard";
import "@/lib/test-hooks";
import { ensureLiveSchedule } from "@/services/live";
import { AiLauncher, AssistantSheet } from "@/components/academy/ai-entry";
import { runPolicySweep } from "@/services/policy";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useHydrated, useSession } from "@/hooks/use-session";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { allowedRoles, canAccess, ROLES } from "@/lib/rbac";
import { blockedBy } from "@/lib/flags";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { AnnouncementBar } from "./announcement-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { Input } from "@/components/ui/form";
import { SimNotice } from "@/components/ui/demo";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import { DEMO_OTP } from "@/data/seed/people";
import type { RoleCode } from "@/data/types";

const PRIVILEGED: RoleCode[] = ["ADM", "FIN", "AUD"];

function ShellSkeleton() {
  return (
    <div className="flex min-h-dvh">
      <div className="hidden w-64 border-r border-line bg-[#f3f3ef] p-4 lg:block">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="mt-6 h-10 w-full" />
        <div className="mt-6 space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-7 w-full" />
          ))}
        </div>
      </div>
      <div className="flex-1 p-6">
        <Skeleton className="h-8 w-60" />
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      </div>
    </div>
  );
}

function MfaGate() {
  const { tx } = useI18n();
  const setMfa = useApp((s) => s.setMfaVerified);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-md py-10">
      <Card className="p-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <ShieldCheck className="h-5.5 w-5.5" />
        </div>
        <h1 className="mt-4 text-lg font-semibold">{tx("Verify it's you", "আপনার পরিচয় যাচাই করুন")}</h1>
        <p className="mt-1 text-[13.5px] text-ink-500">
          {tx("This workspace is privileged. Enter the 6-digit code from your authenticator app (NFR-SEC: MFA for privileged roles).", "এই ওয়ার্কস্পেসটি বিশেষ অধিকারসম্পন্ন। অথেন্টিকেটর অ্যাপের ৬-সংখ্যার কোড দিন (বিশেষ ভূমিকার জন্য MFA)।")}
        </p>
        <form
          className="mt-5 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            await new Promise((r) => setTimeout(r, 500));
            setBusy(false);
            if (code.trim() !== DEMO_OTP) {
              setErr(tx("That code is not correct. Try again.", "কোডটি সঠিক নয়। আবার চেষ্টা করুন।"));
              audit("auth.mfa.failed", "session", "", { severity: "warning" });
              return;
            }
            setMfa(true);
            audit("auth.mfa.verified", "session", "", { severity: "notice" });
            toast.success(tx("Verified", "যাচাই সম্পন্ন"), undefined, true);
          }}
        >
          <Input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, ""));
              setErr("");
            }}
            aria-invalid={!!err}
            aria-label={tx("Authenticator code", "অথেন্টিকেটর কোড")}
            className="h-12 text-center text-xl tracking-[0.5em] tabular"
            placeholder="••••••"
          />
          {err && <p className="text-[12.5px] text-danger-600" role="alert">{err}</p>}
          <Button type="submit" className="w-full" loading={busy} disabled={code.length !== 6}>
            {tx("Verify", "যাচাই করুন")}
          </Button>
        </form>
        <SimNotice className="mt-4">
          {tx("DEMO code: ", "ডেমো কোড: ")}
          <b className="tabular">{DEMO_OTP}</b>
        </SimNotice>
      </Card>
    </div>
  );
}

function Restricted({ path }: { path: string }) {
  const { tx, L } = useI18n();
  const { contexts } = useSession();
  const switchContext = useApp((s) => s.switchContext);
  const allowed = allowedRoles(path);
  const options = allowed === "any" ? [] : contexts.filter((c) => allowed.includes(c.role));
  const curOrg = useApp((s) => s.session.orgId);
  const auto = options.find((o) => o.orgId === curOrg) ?? options[0];
  useEffect(() => {
    // The user owns a workspace that can open this page (e.g. a notification from their seller role): switch to it instead of blocking.
    if (auto) {
      switchContext(auto.orgId, auto.role);
      toast.info(tx(`Switched to your ${ROLES[auto.role].short.en} workspace`, `আপনার ${ROLES[auto.role].short.bn} ওয়ার্কস্পেসে পরিবর্তন করা হয়েছে`));
      return;
    }
    audit("access.denied", "route", path, { severity: "notice" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  if (auto) return <ShellSkeleton />;
  return (
    <Card className="mx-auto max-w-xl">
      <EmptyState
        kind="lock"
        title={tx("This area isn't part of your current workspace", "এই অংশটি আপনার বর্তমান ওয়ার্কস্পেসের অন্তর্ভুক্ত নয়")}
        body={
          allowed === "any"
            ? ""
            : tx("Available to: ", "যাদের জন্য: ") + allowed.map((r) => L(ROLES[r].short)).join(", ") + tx(". Access rules follow the PROPOSED permission matrix (pending AP-08).", "। প্রবেশাধিকার প্রস্তাবিত অনুমতি ম্যাট্রিক্স অনুযায়ী (AP-08 অপেক্ষমাণ)।")
        }
        action={
          <div className="flex flex-wrap justify-center gap-2">
            {options.map((o) => (
              <Button key={o.orgId + o.role} variant="secondary" onClick={() => switchContext(o.orgId, o.role)}>
                {tx("Switch to ", "পরিবর্তন: ")}
                {L(ROLES[o.role].short)} · {L(o.org.name)}
              </Button>
            ))}
            <Link href="/app">
              <Button variant="ghost">{tx("Go to my workspace", "আমার ওয়ার্কস্পেসে যান")}</Button>
            </Link>
          </div>
        }
      />
      <div className="border-t border-line px-5 py-3 text-center text-[12px] text-ink-400">
        <ShieldAlert className="mr-1 inline h-3.5 w-3.5" />
        {tx("Front-end check for the DEMO only. Production enforces access on the server.", "শুধু ডেমোর জন্য ফ্রন্ট-এন্ড যাচাই। প্রোডাকশনে সার্ভারে প্রবেশাধিকার নিয়ন্ত্রিত হবে।")}
      </div>
    </Card>
  );
}

function Suspended() {
  const { tx } = useI18n();
  const signOut = useApp((s) => s.signOut);
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <Card className="max-w-md p-6 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-danger-600" />
        <p className="mt-3 text-[17px] font-semibold text-ink-900">{tx("This account is suspended", "এই অ্যাকাউন্ট স্থগিত")}</p>
        <p className="mt-1 text-[13.5px] text-ink-600">{tx("Contact support if you think this is a mistake.", "ভুল মনে হলে সাপোর্টে যোগাযোগ করুন।")}</p>
        <div className="mt-4 flex justify-center gap-2"><Link href="/contact"><Button variant="secondary">{tx("Contact", "যোগাযোগ")}</Button></Link><Button onClick={() => signOut()}>{tx("Sign out", "সাইন আউট")}</Button></div>
      </Card>
    </div>
  );
}

function FeatureOff({ label }: { label: string }) {
  const { tx } = useI18n();
  return (
    <Card className="mx-auto max-w-xl">
      <EmptyState kind="lock" title={tx("This feature is turned off", "এই ফিচারটি বন্ধ আছে")} body={tx(`"${label}" is not available for your account right now.`, `"${label}" এখন আপনার অ্যাকাউন্টে নেই।`)} action={<Link href="/app"><Button variant="secondary">{tx("Go to my workspace", "আমার ওয়ার্কস্পেসে যান")}</Button></Link>} />
    </Card>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const db = useApp();
  // Give sample live lessons a stored schedule once, before any page clones course data (DEMO).
  useEffect(() => { if (hydrated) ensureLiveSchedule(); }, [hydrated]);
  // Order response window and dispute reply deadlines (FR-ORD-007/012, Boss decision 08 Dec 2026). Checked on load and every minute.
  useEffect(() => {
    if (!hydrated) return;
    runPolicySweep();
    const t = setInterval(() => runPolicySweep(), 60_000);
    return () => clearInterval(t);
  }, [hydrated]);
  const { session, user, role } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  // Idle timeout from admin configuration (FR-IAM-004 session control; minutes are a configurable working assumption).
  const { tx } = useI18n();
  const idleMin = useApp((x) => x.config.sessionMinutes);
  useEffect(() => {
    if (!session.userId || !idleMin) return;
    let last = Date.now();
    const bump = () => { last = Date.now(); };
    const evs = ["pointerdown", "keydown", "scroll", "pointermove"] as const;
    evs.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const t = window.setInterval(() => {
      if (Date.now() - last < idleMin * 60_000) return;
      audit("auth.session_timeout", "session", session.userId!, { detail: `idle ${idleMin} min` });
      useApp.getState().signOut();
      toast.info(tx("Signed out after inactivity", "নিষ্ক্রিয়তার কারণে সাইন আউট"), tx(`No activity for ${idleMin} minutes. Please sign in again.`, `${idleMin} মিনিট কোনো কাজ হয়নি। আবার সাইন ইন করুন।`));
      router.push("/login");
    }, 30_000);
    return () => { evs.forEach((e) => window.removeEventListener(e, bump)); window.clearInterval(t); };
  }, [session.userId, idleMin]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (hydrated && !session.userId) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [hydrated, session.userId, pathname, router]);

  if (!hydrated || !user) return <ShellSkeleton />;
  if (user.status === "suspended") return <Suspended />;

  const needsMfa = role && PRIVILEGED.includes(role) && !session.mfaVerified;
  const allowed = canAccess(pathname, role);
  const offFlag = blockedBy(db, pathname, { role, userId: user.id });

  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <AnnouncementBar />
        <main id="main" className="flex-1 px-4 pt-5 pb-[calc(var(--dock-space)+40px)] sm:px-6 lg:px-8 lg:pb-16">
          <div key={pathname + (role ?? "")} className="page-in mx-auto w-full max-w-[1240px]">
            {needsMfa ? <MfaGate /> : !allowed ? <Restricted path={pathname} /> : offFlag ? <FeatureOff label={offFlag.label[db.lang] ?? offFlag.label.en} /> : <><ServerDashboard pathname={pathname} />{children}</>}
          </div>
        </main>
      </div>
      <AssistantSheet />
      <AiLauncher />
    </div>
  );
}
