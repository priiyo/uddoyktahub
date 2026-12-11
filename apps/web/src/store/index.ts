"use client";
import { create } from "zustand";
import { apiLogout, apiSwitchRole } from "@/services/api";
import { persist, createJSONStorage } from "zustand/middleware";
import type * as T from "@/data/types";
import { entProfiles, tasks, portfolio, learningLog } from "@/data/seed/ent";
import { courseVersions, articles, contracts, studioFeedback } from "@/data/seed/content";
import type { Lang } from "@/lib/utils";
import { users, orgs, memberships } from "@/data/seed/people";
import { courses, programmes, cohorts, enrollments, submissions, certificates } from "@/data/seed/academy";
import {
  categories, listings, offers, wishlistSeed, rfqs, quotes, orders, payments, invoices, refunds, settlements, subscriptions, reviews, disputes,
} from "@/data/seed/commerce";
import {
  studios, mentors, mentorRequests, incubation, notificationsSeed, outboxSeed, threadsSeed, tickets, verifications, moderation, auditSeed,
  announcements, flags, configSeed, campaigns, apiServices, aiLogs, leads,
} from "@/data/seed/platform";

/** Every collection in the DEMO in-browser database. */
export type Db = {
  users: T.User[];
  orgs: T.Org[];
  memberships: T.Membership[];
  courses: T.Course[];
  programmes: T.Programme[];
  cohorts: T.Cohort[];
  enrollments: T.Enrollment[];
  submissions: T.Submission[];
  certificates: T.Certificate[];
  studios: T.StudioWorkspace[];
  offers: T.Offer[];
  categories: T.Category[];
  listings: T.Listing[];
  wishlist: Record<string, string[]>;
  /** Courses a learner saved from the catalogue (heart button), per user id. */
  savedCourses: Record<string, string[]>;
  rfqs: T.RFQ[];
  quotes: T.Quote[];
  orders: T.Order[];
  payments: T.Payment[];
  invoices: T.Invoice[];
  refunds: T.Refund[];
  settlements: T.Settlement[];
  subscriptions: T.Subscription[];
  reviews: T.Review[];
  disputes: T.Dispute[];
  tickets: T.Ticket[];
  notifications: T.Notification[];
  outbox: T.OutboxMsg[];
  threads: T.Thread[];
  mentors: T.Mentor[];
  mentorRequests: T.MentorRequest[];
  incubation: T.IncubationApp[];
  verifications: T.Verification[];
  moderation: T.ModerationItem[];
  audit: T.AuditEvent[];
  announcements: T.Announcement[];
  flags: T.FeatureFlag[];
  config: T.PlatformConfig;
  campaigns: T.Campaign[];
  leads: T.Lead[];
  apiServices: T.ApiService[];
  aiLogs: T.AiLog[];
  notificationPrefs: Record<string, Record<string, { inApp: boolean; email: boolean; sms: boolean }>>;
  entProfiles: T.EntProfile[];
  tasks: T.PlanTask[];
  portfolio: T.PortfolioItem[];
  learningLog: T.LearningLog[];
  courseFeedback: T.CourseFeedback[];
  courseVersions: T.CourseVersion[];
  articles: T.Article[];
  contracts: T.Contract[];
  studioFeedback: T.StudioFeedback[];
};

type Session = {
  userId: string | null;
  role: T.RoleCode | null;
  orgId: string | null;
  mfaVerified: boolean;
  signedInAt?: string;
};

type CollectionKey = { [K in keyof Db]: Db[K] extends { id: string }[] ? K : never }[keyof Db];
type Item<K extends CollectionKey> = Db[K][number];

export type AppState = Db & {
  lang: Lang;
  session: Session;
  sidebarCollapsed: boolean;
  seededAt: string;
  setLang: (l: Lang) => void;
  toggleSidebar: () => void;
  signIn: (userId: string, opts?: { mfa?: boolean }) => void;
  signOut: () => void;
  switchContext: (orgId: string, role: T.RoleCode) => void;
  setMfaVerified: (v: boolean) => void;
  add: <K extends CollectionKey>(key: K, item: Item<K>) => void;
  patch: <K extends CollectionKey>(key: K, id: string, p: Partial<Item<K>> | ((x: Item<K>) => Partial<Item<K>>)) => void;
  remove: <K extends CollectionKey>(key: K, id: string) => void;
  setDb: (p: Partial<Db>) => void;
  resetDemo: () => void;
};

function seedDb(): Db {
  // Deep-copy so the seed modules are never mutated.
  return JSON.parse(
    JSON.stringify({
      users, orgs, memberships, courses, programmes, cohorts, enrollments, submissions, certificates, studios, offers, categories, listings,
      wishlist: wishlistSeed, savedCourses: {}, rfqs, quotes, orders, payments, invoices, refunds, settlements, subscriptions, reviews, disputes, tickets,
      notifications: notificationsSeed, outbox: outboxSeed, threads: threadsSeed, mentors, mentorRequests, incubation, verifications, moderation,
      audit: auditSeed, announcements, flags, config: configSeed, campaigns, leads, apiServices, aiLogs, notificationPrefs: {}, entProfiles, tasks, portfolio, learningLog, courseFeedback: [], courseVersions, articles, contracts, studioFeedback,
    } satisfies Db),
  );
}

const emptySession: Session = { userId: null, role: null, orgId: null, mfaVerified: false };

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      ...seedDb(),
      lang: "bn",
      session: emptySession,
      sidebarCollapsed: false,
      seededAt: new Date().toISOString(),
      setLang: (lang) => set({ lang }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      signIn: (userId, opts) =>
        set((s) => {
          const ms = s.memberships.filter((m) => m.userId === userId);
          const first = ms[0];
          return {
            session: {
              userId,
              orgId: first?.orgId ?? null,
              role: first?.roles[0] ?? null,
              mfaVerified: !!opts?.mfa,
              signedInAt: new Date().toISOString(),
            },
          };
        }),
      signOut: () => {
        apiLogout();
        set({ session: emptySession });
      },
      switchContext: (orgId, role) =>
        set((s) => {
          apiSwitchRole(role, s.orgs.find((o) => o.id === orgId)?.name.en);
          return { session: { ...s.session, orgId, role } };
        }),
      setMfaVerified: (v) => set((s) => ({ session: { ...s.session, mfaVerified: v } })),
      add: (key, item) => set((s) => ({ [key]: [item, ...(s[key] as unknown[])] }) as Partial<AppState>),
      patch: (key, id, p) =>
        set(
          (s) =>
            ({
              [key]: (s[key] as { id: string }[]).map((x) =>
                x.id === id ? { ...x, ...(typeof p === "function" ? (p as (y: typeof x) => object)(x) : p) } : x,
              ),
            }) as Partial<AppState>,
        ),
      remove: (key, id) => set((s) => ({ [key]: (s[key] as { id: string }[]).filter((x) => x.id !== id) }) as Partial<AppState>),
      setDb: (p) => set(p),
      resetDemo: () => { set((s) => ({ ...seedDb(), seededAt: new Date().toISOString(), session: s.session })); resetHooks.forEach((f) => f()); },
    }),
    {
      name: "uddoyktahub-demo-v1",
      version: 4,
      migrate: (persisted, from) => {
        const p = persisted as Partial<Db>;
        // v2: cohorts carry offRoster headcount + aligned capacity (QA B1–B7).
        if (from < 2 && Array.isArray(p.cohorts)) {
          p.cohorts = p.cohorts.map((c) => { const s = cohorts.find((x) => x.id === c.id); return s ? { ...c, capacity: s.capacity, offRoster: s.offRoster } : c; });
        }
        // v2: sample AI-track courses (QA G1).
        if (from < 2 && Array.isArray(p.courses)) {
          const have = new Set(p.courses.map((c) => c.id));
          p.courses = [...p.courses, ...courses.filter((c) => !have.has(c.id))];
        }
        // v3: Bangla is the default language (Boss, 10 Dec 2026); visitors switch to English with the toggle.
        if (from < 3) (p as Partial<AppState>).lang = "bn";
        // v4: batch delivery mode + district, and two sample open offline batches (FR-LMS-003).
        if (from < 4 && Array.isArray(p.cohorts)) {
          p.cohorts = p.cohorts.map((c) => { const s = cohorts.find((x) => x.id === c.id); return s ? { ...c, venue: s.venue, mode: s.mode, district: s.district, open: s.open } : c; });
          const have = new Set(p.cohorts.map((c) => c.id));
          p.cohorts = [...p.cohorts, ...cohorts.filter((c) => !have.has(c.id))];
        }
        return p as AppState;
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => {
        // Persist data + session + preferences, not functions.
        const { setLang, toggleSidebar, signIn, signOut, switchContext, setMfaVerified, add, patch, remove, setDb, resetDemo, ...rest } = s;
        void setLang; void toggleSidebar; void signIn; void signOut; void switchContext; void setMfaVerified; void add; void patch; void remove; void setDb; void resetDemo;
        return rest;
      },
    },
  ),
);

/** Other device-kept stores (e.g. AI chats) register here so "Reset demo" clears them too. */
const resetHooks: (() => void)[] = [];
export function onDemoReset(f: () => void) { resetHooks.push(f); }

/** DEMO test hook: lets the e2e suite and QA scripts read state and switch persona. Prototype only; no real data exists. */
if (typeof window !== "undefined") (window as unknown as { __demo?: typeof useApp }).__demo = useApp;
