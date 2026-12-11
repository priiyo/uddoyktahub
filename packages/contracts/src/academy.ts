import { z } from 'zod';
import { BdMobileSchema } from './iam.js';

/**
 * Academy (SRS §4.4, FR-LMS-001..016) request/response shapes for blueprint EP-037..054.
 * Anything marked "working assumption" is our design to make an SRS feature usable; it is not an SRS rule.
 */

export const COURSE_LANGUAGES = ['bn', 'en', 'bn_en'] as const;
export const COURSE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
// FR-LMS-003
export const COURSE_FORMATS = ['self_paced', 'instructor_led', 'blended', 'cohort'] as const;
// FR-LMS-002
export const LESSON_KINDS = ['text', 'video_embed', 'resource', 'link', 'activity', 'live'] as const;
// FR-LMS-010..012
export const ASSESSMENT_KINDS = ['quiz', 'assignment', 'capstone'] as const;
export const QUESTION_TYPES = ['single', 'multi', 'true_false', 'short_answer'] as const;
// FR-LMS-016
export const VERSION_STATUSES = ['draft', 'in_review', 'published', 'retired'] as const;
export const VERSION_ACTIONS = ['submit', 'publish', 'reject', 'retire', 'revise'] as const;

const id = z.string().uuid();
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const text = (max: number) => z.string().trim().min(1).max(max);

// EP-037 GET /courses (query)
export const CourseQuerySchema = z.object({
  language: z.enum(COURSE_LANGUAGES).optional(),
  level: z.enum(COURSE_LEVELS).optional(),
  format: z.enum(COURSE_FORMATS).optional(),
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const CourseSummarySchema = z.object({
  id,
  titleBn: z.string(),
  titleEn: z.string(),
  description: z.string().nullable(),
  language: z.string(),
  level: z.string(),
  format: z.string(),
  ownerOrgId: id.nullable(),
  status: z.enum(VERSION_STATUSES),
  publishedVersion: z.number().int().nullable(),
});
export const CourseListSchema = z.object({
  items: z.array(CourseSummarySchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
});

// EP-038 POST /courses (FR-LMS-001)
export const CreateCourseRequestSchema = z.object({
  titleBn: text(160),
  titleEn: text(160),
  description: text(4000),
  language: z.enum(COURSE_LANGUAGES),
  level: z.enum(COURSE_LEVELS),
  objectives: z.array(text(300)).min(1).max(20).describe('Learning outcomes'),
  prerequisites: z.string().trim().max(2000).optional(),
  format: z.enum(COURSE_FORMATS),
  ownerOrgId: id.optional().describe('Admin only; a trainer always creates for their active organization'),
});

// EP-039 PUT /courses/{id}/versions/{v}/structure (FR-LMS-002, 010..012)
export const LessonInputSchema = z.object({
  kind: z.enum(LESSON_KINDS),
  title: text(200),
  body: z.string().max(20000).optional(),
  url: z.string().url().max(500).optional().describe('Video embed, link or live-class URL'),
  fileId: id.optional().describe('Downloadable resource (an uploaded file)'),
});

export const QuestionSchema = z.object({
  key: z.string().trim().min(1).max(20),
  type: z.enum(QUESTION_TYPES),
  prompt: text(1000),
  options: z.array(text(300)).max(10).optional(),
  /** Answer key: option index (single), option indexes (multi), boolean (true_false). Short answers are marked by hand. */
  answer: z.union([z.number().int().min(0), z.array(z.number().int().min(0)), z.boolean()]).optional(),
});

export const RubricItemSchema = z.object({ criterion: text(200), maxScore: z.number().positive().max(1000) });

export const AssessmentInputSchema = z.object({
  kind: z.enum(ASSESSMENT_KINDS),
  title: text(200),
  passMark: z
    .number()
    .min(0)
    .optional()
    .describe('Quiz: percent 0-100. Assignment/capstone: total rubric points. Sample value, the SRS sets none.'),
  questions: z.array(QuestionSchema).max(100).optional(),
  rubric: z.array(RubricItemSchema).max(20).optional(),
  dueRule: z
    .object({ dueAt: z.string().datetime({ offset: true }).optional(), maxAttempts: z.number().int().min(1).max(20).optional() })
    .optional()
    .describe('Working assumption: an absolute due time and an attempt limit'),
});

export const StructureRequestSchema = z.object({
  modules: z
    .array(z.object({ title: text(200), lessons: z.array(LessonInputSchema).max(100) }))
    .min(1)
    .max(50),
  assessments: z.array(AssessmentInputSchema).max(50).default([]),
});
export type StructureRequest = z.infer<typeof StructureRequestSchema>;

// EP-040 POST /courses/{id}/versions/{v}/transition (FR-LMS-016)
export const TransitionRequestSchema = z.object({
  action: z.enum(VERSION_ACTIONS),
  note: z.string().trim().max(1000).optional(),
});

// EP-041/042 programmes (FR-LMS-004)
export const CreateProgrammeRequestSchema = z.object({
  name: text(200),
  sponsorContractId: id.optional().describe('Linked institution contract (optional)'),
  budgetNote: z.string().trim().max(1000).optional(),
});

export const COHORT_DELIVERY_MODES = ['online', 'offline', 'hybrid'] as const;

// EP-043 POST /cohorts (FR-LMS-004, 007)
export const CohortEligibilitySchema = z
  .object({ selfEnrol: z.boolean().default(false) })
  .describe('Working assumption: only "learners may self-enrol" is configurable until eligibility rules are agreed');
export const CreateCohortRequestSchema = z
  .object({
    programmeId: id,
    courseId: id,
    courseVersion: z.number().int().min(1).optional().describe('Defaults to the latest published version'),
    name: text(200),
    seats: z.number().int().min(1).max(10000),
    startsOn: dateOnly,
    endsOn: dateOnly,
    enrolOpensAt: z.string().datetime({ offset: true }),
    enrolClosesAt: z.string().datetime({ offset: true }),
    eligibility: CohortEligibilitySchema.default({ selfEnrol: false }),
    deliveryMode: z.enum(COHORT_DELIVERY_MODES).default('online').describe('FR-LMS-003: online, in person (offline) or both'),
    venue: text(200).optional().describe('Institution or partner room; required for offline and hybrid batches'),
    district: text(60).optional().describe('District of the venue; required for offline and hybrid batches'),
    feeBdt: z
      .number()
      .min(0)
      .max(1_000_000)
      .optional()
      .describe('Learner fee for an open (self-enrol) batch, paid through the gateway before the seat is confirmed. SAMPLE amounts; omit for sponsored batches'),
  })
  .refine((c) => c.deliveryMode === 'online' || (!!c.venue && !!c.district), { message: 'Give the venue and district for an offline or hybrid batch', path: ['venue'] })
  .refine((c) => !c.feeBdt || c.eligibility.selfEnrol, { message: 'A learner fee needs self-enrolment turned on', path: ['feeBdt'] })
  .refine((c) => c.endsOn >= c.startsOn, { message: 'endsOn must be on or after startsOn', path: ['endsOn'] })
  .refine((c) => new Date(c.enrolClosesAt) > new Date(c.enrolOpensAt), { message: 'Enrolment must close after it opens', path: ['enrolClosesAt'] });

// GET /batches (FR-LMS-006/007): batches anyone may book now, for the public course page.
export const OpenBatchesQuerySchema = z.object({
  courseId: id.optional(),
  deliveryMode: z.enum(COHORT_DELIVERY_MODES).optional(),
});

// EP-045 PUT /cohorts/{id}/staff (FR-LMS-005)
export const CohortStaffRequestSchema = z.object({
  staff: z.array(z.object({ userId: id, role: z.enum(['trainer', 'mentor', 'coordinator']) })).max(50),
});

// EP-046 POST /cohorts/{id}/enrolments (FR-LMS-006, 007)
export const EnrolRequestSchema = z.object({
  source: z.enum(['nomination', 'invitation', 'self']),
  userId: id.optional(),
  phoneNumber: BdMobileSchema.optional(),
  overrideReason: z
    .string()
    .trim()
    .min(5)
    .max(500)
    .optional()
    .describe('Institution admin only: enrol past capacity or outside the enrolment window (FR-LMS-007 override)'),
});

// EP-049 PUT /cohorts/{id}/attendance (FR-LMS-008)
export const AttendanceRequestSchema = z.object({
  sessionDate: dateOnly,
  records: z.array(z.object({ enrolmentId: id, status: z.enum(['present', 'absent', 'excused']) })).min(1).max(1000),
  reason: z.string().trim().min(3).max(500).optional().describe('Required when changing an existing record'),
});

// EP-051 POST /me/enrolments/{id}/progress (FR-LMS-009)
export const ProgressRequestSchema = z.object({ lessonId: id });

// EP-052 POST /assessments/{id}/attempts (FR-LMS-010..012)
export const AttemptRequestSchema = z.object({
  enrolmentId: id,
  answers: z
    .record(z.string(), z.union([z.number().int(), z.array(z.number().int()), z.boolean(), z.string().max(5000)]))
    .optional()
    .describe('Quiz answers by question key'),
  text: z.string().trim().max(20000).optional().describe('Assignment / capstone write-up'),
  evidenceRef: z.string().trim().max(500).optional().describe('Capstone evidence: offer, portfolio or launch artifact reference (FR-LMS-012)'),
  fileIds: z.array(id).max(10).optional(),
});

// EP-053 POST /attempts/{id}/marking (FR-LMS-011, 012)
export const MarkingRequestSchema = z.object({
  rubricScores: z.array(z.object({ criterion: z.string(), score: z.number().min(0) })).optional(),
  score: z.number().min(0).max(100).optional().describe('Percent, for quizzes without a rubric'),
  feedback: z.string().trim().min(1).max(5000),
});

// EP-054 GET /certificates/verify/{code} (FR-LMS-013)
export const CertificateVerificationSchema = z.object({
  valid: z.boolean(),
  serial: z.string(),
  holder: z.string(),
  courseTitleEn: z.string(),
  courseTitleBn: z.string(),
  courseVersion: z.number().int(),
  cohort: z.string(),
  issuer: z.string().nullable(),
  issuedAt: z.string(),
  revokedAt: z.string().nullable(),
});
