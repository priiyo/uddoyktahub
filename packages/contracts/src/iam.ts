import { z } from 'zod';

/** The 12 SRS user classes (§2.3). Codes match the blueprint `roles.code` CHECK and the web app. */
export const ROLE_CODES = ['VIS', 'ENT', 'TRN', 'INS', 'SME', 'SEL', 'BUY', 'OPS', 'FIN', 'SUP', 'ADM', 'AUD'] as const;
export const RoleCodeSchema = z.enum(ROLE_CODES);
export type RoleCode = z.infer<typeof RoleCodeSchema>;

/**
 * Roles a person can pick for themselves when signing up. Working assumption (not in the SRS):
 * staff roles (OPS, FIN, SUP, ADM, AUD) and organization roles (TRN, INS) are granted, never self-selected.
 */
export const SELF_SERVICE_ROLES = ['ENT', 'SME', 'SEL', 'BUY'] as const satisfies readonly RoleCode[];

/** Bangladesh mobile number in any common form: 01XXXXXXXXX, +8801XXXXXXXXX, 8801XXXXXXXXX. */
export const BdMobileSchema = z
  .string()
  .trim()
  .min(11)
  .max(16)
  .describe('Bangladesh mobile number, e.g. 01710000101 or +8801710000101');

/** Documents a user accepts at registration (FR-IAM-009). Versions are drafts until legal text is approved. */
export const CONSENT_DOCUMENTS = { terms: 'draft-2026-12', privacy: 'draft-2026-12' } as const;

// EP-002 POST /auth/otp/send
export const SendOtpRequestSchema = z.object({ phoneNumber: BdMobileSchema });
export const SendOtpResponseSchema = z.object({
  sent: z.literal(true),
  phoneNumber: z.string().describe('Normalized E.164 number the code was sent to'),
  expiresInSeconds: z.number().int(),
  retryAfterSeconds: z.number().int(),
  demoCode: z.string().optional().describe('DEMO only: the code itself, returned while no SMS gateway is connected (OTP_DEMO_ECHO)'),
});
export type SendOtpResponse = z.infer<typeof SendOtpResponseSchema>;

// EP-003 POST /auth/otp/verify (signs in; creates the account on first verification)
export const VerifyOtpRequestSchema = z.object({
  phoneNumber: BdMobileSchema,
  code: z.string().trim().regex(/^\d{6}$/, 'Code must be 6 digits'),
  /** Required for a new account only (FR-IAM-009). */
  acceptTerms: z.boolean().optional(),
  acceptPrivacy: z.boolean().optional(),
  displayName: z.string().trim().min(2).max(80).optional(),
  intent: z.enum(SELF_SERVICE_ROLES).optional().describe('First role for a new account; defaults to ENT'),
  preferredLocale: z.enum(['bn', 'en']).optional(),
});
export type VerifyOtpRequest = z.infer<typeof VerifyOtpRequestSchema>;

export const RoleAssignmentSchema = z.object({
  id: z.string().uuid(),
  role: RoleCodeSchema,
  orgId: z.string().uuid().nullable(),
  orgName: z.string().nullable(),
});

export const PermissionGrantSchema = z.object({
  capability: z.string(),
  scope: z.string().describe("Cell of the PROPOSED role-permission matrix (AP-08), e.g. 'Y', 'R', 'Own only'"),
});

// EP-008 GET /me
export const MeSchema = z.object({
  user: z.object({
    id: z.string().uuid(),
    displayName: z.string(),
    phoneNumber: z.string().nullable(),
    preferredLocale: z.enum(['bn', 'en']),
    status: z.string(),
  }),
  roles: z.array(RoleAssignmentSchema),
  activeRole: RoleCodeSchema.nullable(),
  activeOrgId: z.string().uuid().nullable(),
  permissions: z.array(PermissionGrantSchema).describe('Permissions of the active role'),
});
export type Me = z.infer<typeof MeSchema>;

export const VerifyOtpResponseSchema = z.object({ isNewUser: z.boolean(), me: MeSchema });

// EP-010 POST /me/context
export const SwitchContextRequestSchema = z.object({
  role: RoleCodeSchema,
  orgId: z.string().uuid().nullable().optional(),
});

// EP-011 GET /me/sessions
export const SessionInfoSchema = z.object({
  id: z.string().uuid(),
  createdAt: z.string(),
  expiresAt: z.string(),
  userAgent: z.string().nullable(),
  ip: z.string().nullable(),
  current: z.boolean(),
});
export const SessionListSchema = z.array(SessionInfoSchema);

// EP-013 GET /me/consents
export const ConsentSchema = z.object({
  document: z.string(),
  documentVersion: z.string(),
  accepted: z.boolean(),
  channel: z.string().nullable(),
  createdAt: z.string(),
});
export const ConsentListSchema = z.array(ConsentSchema);

// EP-017 GET /roles
export const RoleMatrixSchema = z.object({
  status: z.literal('PROPOSED – NOT APPROVED (AP-08)'),
  roles: z.array(z.object({ code: RoleCodeSchema, nameEn: z.string(), nameBn: z.string(), scope: z.string(), privileged: z.boolean() })),
  grants: z.array(z.object({ role: RoleCodeSchema, capability: z.string(), scope: z.string() })),
});
