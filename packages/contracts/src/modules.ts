import { z } from 'zod';

/**
 * Entrepreneur onboarding (FR-ENT), Business Studio (FR-BIZ), subscriptions (FR-SUB), mentorship / incubation
 * (Appendix only: no FRs, labelled working assumptions) and the AI assistant (FR-AI). Blueprint EP-029..036,
 * EP-057..069, EP-113..117, EP-128..131.
 */

const id = z.string().uuid();
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const text = (max: number) => z.string().trim().min(1).max(max);
const list = (max: number, each = 80) => z.array(text(each)).max(max);

// ---------- Entrepreneur onboarding (FR-ENT-001..007) ----------

export const PATHWAYS = ['service', 'product', 'freelance', 'sme_digital'] as const;
// EP-030: a draft may be partial (FR-ENT-005); "complete" needs the required answers.
export const EntProfileRequestSchema = z
  .object({
    district: z.string().trim().max(60).optional(),
    skills: list(30).optional(),
    experienceYears: z.number().int().min(0).max(60).optional(),
    interests: list(30).optional(),
    pathways: z.array(z.enum(PATHWAYS)).max(4).optional(),
    draft: z.record(z.string(), z.unknown()).optional().describe('Free-form answers saved between steps'),
    complete: z.boolean().default(false),
  })
  .refine((v) => !v.complete || (!!v.district && (v.skills?.length ?? 0) > 0 && (v.pathways?.length ?? 0) > 0), {
    message: 'To finish onboarding give your district, at least one skill and one pathway',
    path: ['complete'],
  });

// EP-032
export const ActionTaskUpdateSchema = z.object({ state: z.enum(['todo', 'doing', 'done']) });
// EP-034
export const PortfolioItemRequestSchema = z.object({ kind: z.enum(['skill', 'credential', 'project', 'work_sample']), title: text(160), visibility: z.enum(['private', 'public']).default('private') });
// EP-036: only launch milestones can be self-reported; order and revenue milestones come from verified records.
export const MilestoneRequestSchema = z.object({ kind: z.enum(['business_launch', 'first_listing']), evidenceRef: text(300) });

// ---------- Business Studio (FR-BIZ-001..011) ----------

export const CANVAS_BLOCKS = ['customerSegments', 'valuePropositions', 'channels', 'customerRelationships', 'revenueStreams', 'keyResources', 'keyActivities', 'keyPartners', 'costStructure'] as const;
export const WORKSPACE_STAGES = ['idea', 'validation', 'launch', 'growth'] as const;

// EP-058
export const CreateWorkspaceRequestSchema = z.object({ name: text(120), stage: z.enum(WORKSPACE_STAGES).default('idea') });
// EP-059
export const CanvasRequestSchema = z.object({ fields: z.object(Object.fromEntries(CANVAS_BLOCKS.map((b) => [b, z.string().trim().max(2000).default('')])) as Record<(typeof CANVAS_BLOCKS)[number], z.ZodDefault<z.ZodString>>) });
// EP-060
export const PersonaRequestSchema = z.object({
  name: text(80),
  fields: z.object({ age: z.string().max(40).optional(), location: z.string().max(80).optional(), needs: z.string().max(1000).optional(), pains: z.string().max(1000).optional(), buyingHabits: z.string().max(1000).optional() }),
});
// EP-061
export const OfferRequestSchema = z.object({
  name: text(120),
  description: text(3000),
  scope: z.string().trim().max(2000).optional(),
  deliverables: list(20, 200).default([]),
  priceBdt: z.number().min(0).max(100_000_000),
  leadTimeDays: z.number().int().min(0).max(365),
  terms: z.string().trim().max(2000).optional(),
  aiAssisted: z.boolean().default(false),
});
// Review of a submitted offer by the assigned mentor / trainer (FR-BIZ-004, FR-BIZ-010)
export const OfferReviewSchema = z.object({ decision: z.enum(['approve', 'return']), note: text(1000) });
// EP-063
export const WorksheetRequestSchema = z.object({ offerId: id.optional(), revenue: z.number().min(0), directCost: z.number().min(0), overhead: z.number().min(0) });
// EP-066 + create
export const LaunchTaskRequestSchema = z.object({ title: text(200), dueDate: dateOnly.optional(), milestone: z.boolean().default(false) });
export const LaunchTaskUpdateSchema = z.object({ state: z.enum(['todo', 'doing', 'done']).optional(), title: text(200).optional(), dueDate: dateOnly.optional() });
// EP-067
export const MentorCommentRequestSchema = z.object({ targetType: z.enum(['canvas', 'offer', 'plan']), targetId: id.optional(), body: text(3000), actionItems: list(10, 300).default([]) });
// EP-068: SME digital-readiness answers, 0 (not at all) .. 4 (fully)
export const SME_QUESTIONS = ['online_presence', 'digital_payments', 'record_keeping', 'online_marketing', 'customer_service', 'staff_skills'] as const;
export const SmeReadinessRequestSchema = z.object({ answers: z.object(Object.fromEntries(SME_QUESTIONS.map((q) => [q, z.number().int().min(0).max(4)])) as Record<(typeof SME_QUESTIONS)[number], z.ZodNumber>) });
// EP-069
export const PublishRequestSchema = z.object({ consentToPublish: z.literal(true, { message: 'Confirm that you want this profile to be public' }), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{3,60}$/, 'Use 3-60 letters, numbers or dashes') });

// ---------- Subscriptions (FR-SUB-001..005) ----------

// EP-114
export const PlanRequestSchema = z.object({
  audience: z.enum(['entrepreneur', 'sme', 'institution', 'partner']),
  nameEn: text(60),
  nameBn: text(60),
  priceBdtMonth: z.number().min(0).max(1_000_000),
  features: list(20, 200),
  limits: z.record(z.string(), z.number().int().min(-1)).default({}).describe('-1 = unlimited'),
  isActive: z.boolean().default(true),
});
// EP-115
export const SubscribeRequestSchema = z.object({ planCode: text(40) });
// EP-116
export const SubscriptionChangeSchema = z
  .object({ action: z.enum(['upgrade', 'downgrade', 'cancel']), planCode: text(40).optional() })
  .refine((v) => v.action === 'cancel' || !!v.planCode, { message: 'Choose the plan to change to', path: ['planCode'] });

// ---------- Mentorship and incubation (Appendix only: working assumptions) ----------

export const MentorProfileRequestSchema = z.object({ expertise: list(15).min(1), bio: text(1500) });
export const SessionRequestSchema = z.object({ mentorUserId: id, topic: text(200), scheduledAt: z.iso.datetime({ offset: true }), mode: z.enum(['online', 'offline']) });
export const SessionActionSchema = z
  .object({ action: z.enum(['confirm', 'decline', 'complete', 'cancel']), note: z.string().trim().max(2000).optional() })
  .refine((v) => !['decline', 'complete'].includes(v.action) || !!v.note, { message: 'Add a short note', path: ['note'] });

export const INCUBATION_CRITERIA = [
  { id: 'plan', weight: 25 },
  { id: 'demand', weight: 25 },
  { id: 'founder', weight: 20 },
  { id: 'impact', weight: 15 },
  { id: 'feasible', weight: 15 },
] as const;
export const IncubationApplyRequestSchema = z.object({ programmeId: id, workspaceId: id.optional(), pitch: text(3000) });
export const IncubationScoreRequestSchema = z.object({ scores: z.object(Object.fromEntries(INCUBATION_CRITERIA.map((c) => [c.id, z.number().int().min(1).max(5)])) as Record<(typeof INCUBATION_CRITERIA)[number]['id'], z.ZodNumber>) });
export const IncubationDecisionSchema = z.object({ decision: z.enum(['shortlist', 'accept', 'reject']), note: text(1000) });

// ---------- AI assistant (FR-AI-001..008) ----------

export const AI_FEATURES = ['business_description', 'listing_draft', 'learning_explanation', 'task_guidance'] as const;
// EP-128
export const AiDraftRequestSchema = z.object({ feature: z.enum(AI_FEATURES), input: text(2000), locale: z.enum(['bn', 'en']).default('bn') });
export const AiFeedbackSchema = z.object({ accepted: z.boolean() });
// EP-129
export const AiReportRequestSchema = z.object({ reason: z.enum(['unsafe', 'inaccurate', 'offensive', 'other']), details: z.string().trim().max(1000).optional() });
// EP-131
export const AiSettingsRequestSchema = z.object({ enabled: z.boolean(), quotaPerDay: z.number().int().min(0).max(1000) });
