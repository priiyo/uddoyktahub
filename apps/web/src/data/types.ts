import type { Bi } from "@/lib/utils";

/** The 12 SRS user classes (SRS §2.3 p.7). Visitor is the signed-out state. */
export type RoleCode = "VIS" | "ENT" | "TRN" | "INS" | "SME" | "SEL" | "BUY" | "OPS" | "FIN" | "SUP" | "ADM" | "AUD";

export type User = {
  id: string;
  name: string;
  nameBn: string;
  email: string;
  phone: string;
  avatarHue: number;
  /** Profile photo (DEMO: small data URL kept in this browser). */
  photo?: string;
  district: string;
  headline: Bi;
  mfaEnabled: boolean;
  status: "active" | "pending" | "suspended";
  createdAt: string;
  lastActiveAt: string;
  persona: Bi;
  /** DEMO only: a non-secret hash for accounts created in the browser. Seed personas use the shared demo password. */
  pw?: string;
  consents?: { doc: "terms" | "privacy" | "seller" | "programme"; version: string; at: string; source: string }[];
  langPref?: "en" | "bn";
  failedLogins?: number;
  lockedUntil?: string;
};

type OrgType = "personal" | "institution" | "sme" | "corporate" | "platform" | "provider";
export type Org = {
  id: string;
  name: Bi;
  type: OrgType;
  district: string;
  verified: "verified" | "pending" | "unverified" | "rejected";
  tradeLicense?: string;
  tin?: string;
  createdAt: string;
  units?: string[];
  /** FR-ORG-003: pending and past invitations. The invitee must accept before getting access. */
  invites?: OrgInvite[];
};

export type OrgInvite = { id: string; contact: string; roles: RoleCode[]; by: string; at: string; status: "invited" | "accepted" | "declined" | "cancelled"; decidedAt?: string };

export type Membership = { userId: string; orgId: string; roles: RoleCode[]; unit?: string };

export type Course = {
  id: string;
  slug: string;
  title: Bi;
  summary: Bi;
  category: "business" | "digital" | "finance" | "marketing" | "craft" | "agri" | "ai";
  level: "beginner" | "intermediate" | "advanced";
  language: "bn" | "en" | "both";
  hours: number;
  price: number;
  trainerId: string;
  hue: number;
  rating: number;
  learners: number;
  outcomes: Bi[];
  modules: { id: string; title: Bi; lessons: Lesson[] }[];
  status: "published" | "draft" | "review" | "changes";
  version: number;
  updatedAt: string;
  /** Trainer-uploaded cover image (DEMO: small data URL kept in the browser). */
  cover?: string;
  /** Set when a trainer submits for review. */
  submittedAt?: string;
  /** Admin's note when changes are requested. */
  reviewNote?: string;
  /** Latest approved version that learners see (stays live while an update is reviewed). */
  liveVersion?: number;
  publishedAt?: string;
  publishedBy?: string;
};
export type Lesson = {
  id: string;
  title: Bi;
  kind: "video" | "reading" | "quiz" | "assignment" | "live";
  minutes: number;
  body?: Bi;
  /** DEMO video: file name or link kept; the file itself never leaves the browser. */
  video?: LessonVideo;
  /** Live class schedule; a recording turns the lesson into a video lesson. */
  live?: LessonLive;
};
export type LessonVideo = { source: "upload" | "link"; name: string; url?: string; seconds: number; thumb?: string; fromLive?: boolean };
export type LessonLive = { at: string; minutes: number; provider: "meet" | "zoom" | "jitsi" | "other"; link: string; status: "scheduled" | "live" | "ended"; startedAt?: string; endedAt?: string };

export type Programme = {
  id: string;
  orgId: string;
  name: Bi;
  sponsor: Bi;
  budget: number;
  spent: number;
  target: number;
  startDate: string;
  endDate: string;
  status: "draft" | "active" | "closed";
  districts: string[];
  /** Programme thumbnail. DEMO. */
  cover?: string;
};

export type CohortMode = "online" | "offline" | "hybrid";

export type Cohort = {
  id: string;
  programmeId: string;
  orgId: string;
  courseId: string;
  name: Bi;
  trainerId: string;
  startDate: string;
  endDate: string;
  capacity: number;
  status: "planned" | "running" | "completed";
  schedule: Bi;
  venue: Bi;
  /** Delivery mode (FR-LMS-003: instructor-led / blended). Venues are institution or partner sites, never platform-owned centres (SRS 2.6). */
  mode?: CohortMode;
  /** District key from DISTRICTS, for offline and hybrid batches. */
  district?: string;
  /** Open to any learner by self-enrolment at the course fee (FR-LMS-006/007); otherwise sponsor members only. */
  open?: boolean;
  /** Learners in the cohort who are not modelled as demo accounts (sample headcount). DEMO. */
  offRoster?: number;
  /** People invited by the institution who have not joined yet (status "Invited"). */
  invites?: { id: string; phone: string; name?: string; userId?: string; at: string; by: string }[];
};

export type Enrollment = {
  id: string;
  userId: string;
  courseId: string;
  cohortId?: string;
  status: "active" | "completed" | "withdrawn" | "waitlist";
  enrolledAt: string;
  completedLessons: string[];
  lastLessonId?: string;
  score?: number;
  attendance: Record<string, "present" | "absent" | "late">;
};

export type Submission = {
  id: string;
  userId: string;
  courseId: string;
  lessonId: string;
  kind: "quiz" | "assignment" | "capstone";
  submittedAt: string;
  status: "submitted" | "graded" | "returned";
  score?: number;
  feedback?: string;
  text?: string;
  fileName?: string;
};

export type Certificate = {
  id: string;
  code: string;
  userId: string;
  courseId: string;
  issuedAt: string;
  status: "valid" | "revoked";
};

export type StudioWorkspace = {
  id: string;
  ownerId: string;
  orgId: string;
  businessName: string;
  sector: string;
  district: string;
  stage: "idea" | "validation" | "launch" | "growth";
  setupStep: number;
  setupData: Record<string, string>;
  canvas: Record<string, string>;
  persona: Record<string, string>;
  plan: { id: string; title: Bi; body: string; done: boolean }[];
  pricing: { cost: number; hours: number; margin: number; competitor: number };
  readiness: Record<string, boolean>;
  documents: StudioDoc[];
  savedAt: string;
};
export type StudioDoc = {
  id: string;
  name: string;
  kind: "trade-license" | "tin" | "nid" | "plan" | "brand" | "other";
  size: string;
  uploadedAt: string;
  scan: "clean" | "pending" | "flagged";
};

export type Offer = {
  id: string;
  workspaceId: string;
  ownerId: string;
  title: Bi;
  summary: Bi;
  category: string;
  packages: Pkg[];
  status: "draft" | "submitted" | "approved" | "changes" | "published";
  aiAssisted: boolean;
  updatedAt: string;
  /** Offer thumbnail (FR-BIZ offer media). DEMO. */
  cover?: string;
};

export type Pkg = { tier: "basic" | "standard" | "premium"; name: Bi; price: number; days: number; revisions: number; features: Bi[] };

export type Listing = {
  id: string;
  slug: string;
  sellerId: string;
  orgId: string;
  kind: "service" | "product" | "digital";
  title: Bi;
  summary: Bi;
  description: Bi;
  category: string;
  district: string;
  packages: Pkg[];
  rating: number;
  reviews: number;
  orders: number;
  hue: number;
  tags: string[];
  status: "draft" | "pending" | "published" | "changes" | "suspended";
  /** True only when the seller paused it; a suspension by marketplace operations cannot be lifted by the seller (BR-004). */
  pausedBySeller?: boolean;
  delivery: "online" | "onsite" | "both";
  createdAt: string;
  featured?: boolean;
  /** Seller-uploaded thumbnail (FR-MKT-003 media). DEMO: data URL in this browser. */
  cover?: string;
  stock?: number;
  responseHours: number;
};

export type RFQ = {
  id: string;
  code: string;
  buyerId: string;
  orgId: string;
  title: string;
  category: string;
  description: string;
  budgetMin: number;
  budgetMax: number;
  deadline: string;
  district: string;
  visibility: "public" | "invited";
  invited: string[];
  status: "draft" | "open" | "quoted" | "awarded" | "closed" | "cancelled";
  createdAt: string;
  attachments: string[];
};
export type Quote = {
  id: string;
  rfqId: string;
  sellerId: string;
  amount: number;
  days: number;
  note: string;
  status: "submitted" | "shortlisted" | "accepted" | "declined" | "withdrawn";
  submittedAt: string;
  validUntil: string;
};

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "in_progress"
  | "delivered"
  | "revision"
  | "completed"
  | "cancelled"
  | "disputed"
  | "refunded";

export type Order = {
  id: string;
  code: string;
  buyerId: string;
  buyerOrgId: string;
  sellerId: string;
  listingId?: string;
  rfqId?: string;
  title: Bi;
  tier: Pkg["tier"];
  amount: number;
  feePct: number;
  status: OrderStatus;
  createdAt: string;
  dueAt: string;
  timeline: { at: string; status: OrderStatus | "note"; by: string; note?: string }[];
  deliveredFiles: string[];
  reviewed?: boolean;
  sponsorProgrammeId?: string;
};

type PaymentStatus = "created" | "pending" | "succeeded" | "failed" | "cancelled" | "refunded" | "partially_refunded";
export type Payment = {
  id: string;
  code: string;
  orderId?: string;
  invoiceId?: string;
  payerId: string;
  amount: number;
  fee: number;
  method: "bkash" | "nagad" | "card" | "bank" | "rocket";
  status: PaymentStatus;
  createdAt: string;
  callbacks: { at: string; event: string; verified: boolean; duplicate?: boolean }[];
  pspRef: string;
  reconciled: boolean;
};

export type Invoice = {
  id: string;
  code: string;
  orgId: string;
  userId?: string;
  kind: "subscription" | "cohort" | "order" | "package";
  description: Bi;
  amount: number;
  vat: number;
  status: "draft" | "issued" | "paid" | "overdue" | "void";
  issuedAt: string;
  dueAt: string;
  /** Plan change carried by a subscription invoice; applied only after verified payment. */
  meta?: { plan: Subscription["plan"]; cycle: Subscription["cycle"] };
};

export type Refund = {
  id: string;
  code: string;
  paymentId: string;
  orderId?: string;
  amount: number;
  reason: string;
  requestedBy: string;
  approvedBy?: string;
  status: "requested" | "approved" | "rejected" | "processed";
  createdAt: string;
};

export type Settlement = {
  id: string;
  code: string;
  sellerId: string;
  period: string;
  gross: number;
  fee: number;
  net: number;
  status: "scheduled" | "processing" | "settled" | "on_hold";
  orders: string[];
  settledAt?: string;
};

export type Subscription = {
  id: string;
  orgId: string;
  userId: string;
  plan: "free" | "starter" | "growth" | "pro";
  status: "active" | "trial" | "past_due" | "cancelled";
  renewsAt: string;
  cycle: "monthly" | "yearly";
};

export type Review = {
  id: string;
  orderId: string;
  listingId?: string;
  authorId: string;
  sellerId: string;
  rating: number;
  text: string;
  createdAt: string;
  status: "published" | "flagged" | "hidden";
  reply?: string;
};

export type Dispute = {
  id: string;
  code: string;
  orderId: string;
  raisedBy: string;
  reason: string;
  detail: string;
  status: "open" | "investigating" | "resolved_buyer" | "resolved_seller" | "closed";
  createdAt: string;
  assignee?: string;
  notes: { at: string; by: string; text: string }[];
  /** Seller's first reply (Boss decision 08 Dec 2026: seller replies within 3 days). */
  sellerRespondedAt?: string;
  /** Set once when the seller reply deadline passed without a reply (ops were alerted). */
  replyOverdueAt?: string;
};

export type Ticket = {
  id: string;
  code: string;
  userId: string;
  subject: string;
  category: "account" | "payment" | "order" | "course" | "technical" | "other";
  priority: "low" | "normal" | "high" | "urgent";
  status: "open" | "pending" | "resolved" | "closed";
  createdAt: string;
  slaDueAt: string;
  assignee?: string;
  messages: { at: string; by: string; text: string; internal?: boolean }[];
};

export type Notification = {
  id: string;
  userId: string;
  title: Bi;
  body: Bi;
  kind: "order" | "payment" | "learning" | "studio" | "system" | "rfq" | "mentor" | "moderation";
  href?: string;
  read: boolean;
  createdAt: string;
};

export type OutboxMsg = {
  id: string;
  channel: "email" | "sms" | "push";
  to: string;
  template: string;
  subject: string;
  body: string;
  createdAt: string;
  status: "queued" | "sent" | "delivered" | "failed";
};

export type Thread = {
  id: string;
  orderId?: string;
  participants: string[];
  messages: { id: string; by: string; text: string; at: string; file?: string }[];
};

export type Mentor = {
  id: string;
  userId: string;
  expertise: string[];
  bio: Bi;
  sessions: number;
  rating: number;
  languages: ("bn" | "en")[];
  slots: string[];
};
export type MentorRequest = {
  id: string;
  mentorId: string;
  menteeId: string;
  topic: string;
  message: string;
  slot: string;
  status: "requested" | "accepted" | "declined" | "completed";
  createdAt: string;
  notes?: string;
};

export type IncubationApp = {
  id: string;
  userId: string;
  programme: Bi;
  status: "draft" | "submitted" | "shortlisted" | "accepted" | "rejected";
  milestones: { id: string; title: Bi; due: string; done: boolean }[];
  readinessScore: number;
  submittedAt?: string;
  pitch?: string;
  /** Reviewer scores per criterion (1-5). Criteria are a working assumption, not SRS. */
  scores?: Record<string, number>;
  reviewNote?: string;
  decidedAt?: string;
  decidedBy?: string;
  history?: { at: string; by: string; status: IncubationApp["status"] | "scored"; note?: string }[];
};

export type Verification = {
  id: string;
  subjectType: "org" | "seller" | "user";
  subjectId: string;
  docs: string[];
  status: "pending" | "approved" | "rejected" | "info_requested";
  submittedAt: string;
  reviewer?: string;
  note?: string;
  decidedAt?: string;
};

export type ModerationItem = {
  id: string;
  kind: "listing" | "offer" | "review" | "report";
  refId: string;
  title: string;
  reason: string;
  reporter?: string;
  status: "pending" | "approved" | "changes" | "rejected" | "removed";
  createdAt: string;
  aiFlag?: string;
  note?: string;
  decidedAt?: string;
  decidedBy?: string;
};

export type AuditEvent = {
  id: string;
  at: string;
  actorId: string;
  role: RoleCode | "SYSTEM";
  action: string;
  entity: string;
  entityId: string;
  orgId?: string;
  detail?: string;
  ip: string;
  severity: "info" | "notice" | "warning" | "critical";
};

export type Announcement = { id: string; title: Bi; body: Bi; audience: "all" | RoleCode; createdAt: string; active: boolean };

export type FlagAudience = { mode: "all" | "roles" | "cohorts"; roles?: RoleCode[]; cohorts?: string[] };
export type FeatureFlag = { key: string; label: Bi; enabled: boolean; scope: "global" | "pilot"; note: string; audience?: FlagAudience; changedAt?: string; changedBy?: string };

export type Category = { id: string; name: Bi; parent?: string; icon: string; active: boolean; listings: number };

export type PlatformConfig = {
  commissionPct: number;
  vatPct: number;
  otpTtlSec: number;
  sessionMinutes: number;
  maxUploadMb: number;
  aiQuotaPerDay: number;
  /** FR-ORD-007 seller response window in hours (Boss decision 08 Dec 2026: 48). */
  sellerResponseHours?: number;
  /** FR-ORD-012 dispute window after delivery in days (Boss decision 08 Dec 2026: 7). */
  disputeWindowDays?: number;
  /** Seller reply deadline after a dispute opens, in days (Boss decision 08 Dec 2026: 3). */
  disputeReplyDays?: number;
  pendingFeeChange?: { value: number; by: string; at: string };
  lastFeeDecision?: { value: number; from: number; by: string; at: string; approved: boolean; decidedBy: string; decidedAt: string };
  /** Admin-edited message templates (FR-COM-002); defaults live in data/templates.ts. */
  templates?: Record<string, { en: string; bn: string; subject?: string; v: number; at: string; by: string }>;
};

export type Campaign = {
  id: string;
  name: string;
  channel: "email" | "sms" | "push" | "in-app";
  audience: string;
  status: "draft" | "scheduled" | "running" | "completed";
  sent: number;
  opened: number;
  converted: number;
  startAt: string;
};

export type ApiService = {
  id: string;
  name: string;
  kind: "psp" | "sms" | "email" | "storage" | "ai" | "maps";
  status: "operational" | "degraded" | "down";
  latencyMs: number;
  errorRate: number;
  calls24h: number;
};

export type AiLog = { id: string; userId: string; feature: string; prompt: string; output: string; at: string; accepted: boolean; reported?: string };

export type EntProfile = {
  id: string; // = userId
  skills: string[];
  experience: string;
  interests: string[];
  availability: "part" | "full" | "weekends";
  stage: "idea" | "side" | "running" | "growing";
  pathways: ("service" | "product" | "freelance" | "sme-digital" | "startup")[];
  step: number;
  completed: boolean;
  updatedAt: string;
};
export type PlanTask = { id: string; userId: string; title: Bi; due: string; done: boolean; href?: string; source: "plan" | "mentor" | "custom" };
export type PortfolioItem = { id: string; userId: string; kind: "skill" | "credential" | "project" | "sample"; title: string; detail: string; file?: string; scan?: "clean" | "pending"; createdAt: string; cover?: string };
export type LearningLog = { id: string; userId: string; day: string; minutes: number; lessons: number };
export type CourseFeedback = { id: string; userId: string; courseId: string; rating: number; text: string; at: string };
export type CourseVersion = { id: string; courseId: string; version: number; note: string; by: string; at: string; status: "published" | "draft" | "review"; lessons: number };
export type Article = { id: string; slug: string; title: Bi; body: Bi; category: "getting-started" | "learning" | "selling" | "buying" | "payments" | "account" | "resources"; audience: "public" | "members"; status: "draft" | "review" | "published" | "changes"; updatedAt: string; views: number; helpful: number; submittedAt?: string; submittedBy?: string; reviewNote?: string; publishedAt?: string; publishedBy?: string };
export type Contract = { id: string; code: string; orgId: string; title: Bi; counterparty: string; value: number; startDate: string; endDate: string; status: "draft" | "active" | "expired"; file?: string; programmeId?: string };
export type StudioFeedback = { id: string; workspaceId: string; by: string; section: string; text: string; at: string; resolved: boolean };

/** Visitor enquiry from the public contact form (SRS §2.3 Visitor "enquiry"; no FR). Marketing lead tracking is a proposal (D17, status C). */
export type Lead = { id: string; code: string; name: string; org?: string; email: string; phone?: string; topic: "institution" | "corporate" | "seller" | "press" | "other"; message: string; source: "contact" | "institutions" | "campaign"; status: "new" | "contacted" | "qualified" | "closed"; createdAt: string; consent: boolean };
