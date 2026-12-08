import { z } from 'zod';
import { RoleCodeSchema } from './iam.js';

/** Staff desks: admin, approvals, governance, support and notifications (SRS §4.10, §4.13, §4.14). */
const id = z.string().uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
const iso = z.iso.datetime({ offset: true });

// EP-016 (FR-IAM-011): reason is always required.
export const UserStatusRequestSchema = z.object({ status: z.enum(['active', 'suspended', 'restricted', 'closed']), reason: text(500) });
// EP-018 (FR-IAM-007): privileged roles become an approval request (BR-014).
export const RoleGrantRequestSchema = z.object({ userId: id, role: RoleCodeSchema, orgId: id.nullable().default(null), validUntil: iso.optional(), reason: text(500) });
// EP-019
export const RoleRevokeRequestSchema = z.object({ reason: text(500) });

// EP-142 (FR-ADM-004): checker is never the maker.
export const APPROVAL_ACTIONS = ['role_grant', 'fee_change', 'manual_adjustment', 'refund', 'parameter_change'] as const;
export const ApprovalDecisionSchema = z.object({ decision: z.enum(['approve', 'reject']), note: text(500) });
// EP-140 (FR-ADM-002)
export const ParameterRequestSchema = z.object({ value: z.json(), reason: text(500) });
// EP-144 (FR-ADM-007)
export const FeatureFlagRequestSchema = z.object({ enabled: z.boolean(), environment: z.enum(['production', 'preview', 'development']).default('production'), cohortId: id.nullable().default(null) });

// EP-105 (FR-PAY-006, BR-010): effective-dated, future only, maker-checker.
export const FeeScheduleRequestSchema = z.object({ categoryId: id.nullable().default(null), basis: z.enum(['percent', 'flat']), rate: z.number().min(0).max(100_000), effectiveFrom: iso, reason: text(500) });

// EP-120/121
export const NotificationsReadSchema = z.object({ ids: z.array(id).max(200).optional().describe('Leave out to mark all as read') });
// EP-123 (FR-COM-004)
export const TemplateRequestSchema = z.object({ channel: z.enum(['in_app', 'email', 'sms']), locale: z.enum(['bn', 'en']), subject: z.string().trim().max(200).optional(), body: text(2000) });

// EP-125..127 (FR-COM-006). Response targets are not in the SRS (TBD-08): working assumption S1 4h, S2 8h, S3 24h, S4 72h.
export const TICKET_CATEGORIES = ['account', 'payment', 'order', 'course', 'technical', 'other'] as const;
export const TICKET_SLA_HOURS = { S1: 4, S2: 8, S3: 24, S4: 72 } as const;
export const TicketRequestSchema = z.object({ category: z.enum(TICKET_CATEGORIES), severity: z.enum(['S1', 'S2', 'S3', 'S4']).default('S3'), subject: text(200), description: text(4000), reference: z.string().trim().max(120).optional() });
export const TicketActionSchema = z
  .object({ action: z.enum(['assign', 'comment', 'escalate', 'wait', 'resolve', 'close', 'reopen']), note: z.string().trim().max(4000).optional(), assigneeId: id.optional(), internal: z.boolean().default(false) })
  .refine((v) => !['comment', 'resolve', 'escalate'].includes(v.action) || !!v.note, { message: 'Add a note', path: ['note'] });

// EP-014 / EP-147 (FR-GOV-002, FR-ADM-008, FR-GOV-004)
export const DataRequestSchema = z.object({ kind: z.enum(['access', 'correction', 'export', 'closure']), details: z.string().trim().max(1000).optional() });
export const DataRequestCompleteSchema = z.object({ note: text(500) });
export const LegalHoldRequestSchema = z.object({ subjectType: z.enum(['user', 'organization', 'order']), subjectId: id, reason: text(500) });

// EP-132..137 (FR-ANL-001..006)
export const DASHBOARD_IDS = ['D01', 'D02', 'D03', 'D04', 'D05', 'D06', 'D07', 'D08', 'D09', 'D10', 'D11', 'D12', 'D13', 'D14', 'D15', 'D16', 'D17', 'D18', 'D19', 'D20'] as const;
export const REPORTS = ['funnel', 'cohorts', 'marketplace', 'impact'] as const;
export const ExportRequestSchema = z.object({ report: z.enum(REPORTS), format: z.enum(['csv']).default('csv'), from: iso.optional(), to: iso.optional() });
