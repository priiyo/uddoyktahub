import { z } from 'zod';

/**
 * Marketplace, RFQ, orders and payments (SRS §4.6-4.8: FR-MKT, FR-ORD, FR-PAY; BR-003, BR-008, BR-010..012)
 * request/response shapes for blueprint EP-023/027/028, EP-070..090, EP-095..097, EP-099..101, EP-104, EP-106..108.
 * Anything marked "working assumption" is our design to make an SRS feature usable; it is not an SRS rule.
 * No wallet, stored balance, escrow or payout instruction exists anywhere here (BR-012, C-02).
 */

const id = z.string().uuid();
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const text = (max: number) => z.string().trim().min(1).max(max);
const money = z.number().nonnegative().max(100_000_000).multipleOf(0.01);

// ---------- Seller / organization verification (FR-ORG-004/005, BR-003) ----------

// EP-020 POST /organizations: self-service organization profile (FR-ORG-001/002). Institutions and platform orgs are
// created by staff, so only seller businesses, corporate buyers and SMEs can be created here (working assumption).
export const SELF_SERVICE_ORG_TYPES = ['seller_business', 'corporate_buyer', 'sme'] as const;
export const CreateOrganizationSchema = z.object({
  type: z.enum(SELF_SERVICE_ORG_TYPES),
  legalName: text(160),
  tradingName: text(160).optional(),
  district: text(60).optional(),
});

// EP-023 POST /organizations/{orgId}/verification
export const VerificationSubmitSchema = z.object({
  level: z.enum(['basic', 'business']).default('basic').describe('TBD-05: levels not defined by the SRS; working assumption'),
  evidence: z
    .array(z.object({ evidenceType: z.enum(['nid', 'trade_licence', 'tin', 'bank_statement', 'other']), reference: text(200) }))
    .min(1)
    .max(10)
    .describe('DEMO: a reference text stands in for an uploaded file until file storage is built'),
});

// EP-028 POST /ops/verification-cases/{id}/decision
export const VerificationDecisionSchema = z
  .object({ decision: z.enum(['approve', 'reject', 'resubmission']), reason: z.string().trim().max(500).optional() })
  .refine((v) => v.decision === 'approve' || !!v.reason, { message: 'A reason is required to reject or ask for resubmission', path: ['reason'] });

// ---------- Listings (FR-MKT-001..010) ----------

export const LISTING_KINDS = ['service', 'product', 'package'] as const;
export const PRICE_MODELS = ['fixed', 'quote_required', 'package'] as const;
export const LISTING_STATUSES = ['draft', 'submitted', 'in_review', 'revision_requested', 'approved', 'published', 'suspended', 'expired', 'withdrawn'] as const;

export const PackageSchema = z.object({ name: text(60), priceBdt: money, deliveryDays: z.number().int().min(0).max(365), includes: z.array(text(200)).max(20).default([]) });

export const ListingContentSchema = z
  .object({
    titleEn: text(140),
    titleBn: text(140),
    description: text(5000),
    priceModel: z.enum(PRICE_MODELS),
    priceBdt: money.optional(),
    packages: z.array(PackageSchema).max(4).optional(),
    deliveryTerms: text(1000),
    coverage: z.array(text(60)).min(1).max(64).describe('Districts served, or "Online"'),
    attributes: z.record(z.string(), z.unknown()).optional(),
  })
  .refine((v) => v.priceModel !== 'fixed' || v.priceBdt !== undefined, { message: 'A fixed-price listing needs priceBdt', path: ['priceBdt'] })
  .refine((v) => v.priceModel !== 'package' || (v.packages?.length ?? 0) > 0, { message: 'A package listing needs at least one package', path: ['packages'] });

// EP-074 POST /listings
export const CreateListingRequestSchema = z.object({ categoryId: id, kind: z.enum(LISTING_KINDS), content: ListingContentSchema });
// EP-075 POST /listings/{id}/versions
export const ListingVersionRequestSchema = z.object({ content: ListingContentSchema, changeNote: text(300) });

// EP-072 GET /listings
export const ListingQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  categoryId: id.optional(),
  location: z.string().trim().max(60).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  kind: z.enum(LISTING_KINDS).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const ListingSummarySchema = z.object({
  id,
  categoryId: id.nullable(),
  kind: z.string(),
  priceModel: z.string(),
  status: z.string(),
  titleEn: z.string(),
  titleBn: z.string(),
  fromPriceBdt: z.number().nullable(),
  coverage: z.array(z.string()),
  seller: z.object({ userId: id, displayName: z.string(), orgName: z.string().nullable() }),
  rating: z.object({ average: z.number().nullable(), count: z.number().int() }),
});
export const ListingListSchema = z.object({ items: z.array(ListingSummarySchema), total: z.number().int(), page: z.number().int(), pageSize: z.number().int() });

// EP-078 POST /ops/moderation/listing/{id}
export const MODERATION_ACTIONS = ['approve', 'reject', 'request_revision', 'suspend', 'expire', 'reinstate'] as const;
export const ModerationRequestSchema = z
  .object({ action: z.enum(MODERATION_ACTIONS), reason: z.string().trim().max(500).optional() })
  .refine((v) => v.action === 'approve' || !!v.reason, { message: 'A reason code or note is required for this action', path: ['reason'] });

// EP-080 POST /listings/{id}/reports
export const ListingReportRequestSchema = z.object({ reason: z.enum(['fraud', 'prohibited', 'policy', 'other']), details: z.string().trim().max(1000).optional() });
// EP-081 follow-up: POST /ops/reports/{id}
export const ReportDecisionSchema = z.object({ status: z.enum(['actioned', 'dismissed']), note: text(500) });

// ---------- RFQ and quotes (FR-ORD-001..004) ----------

// EP-082 POST /rfqs
export const CreateRfqRequestSchema = z
  .object({
    categoryId: id.optional(),
    title: text(140),
    scope: text(5000),
    budgetMinBdt: money.optional(),
    budgetMaxBdt: money.optional(),
    location: text(60),
    deadline: dateOnly,
  })
  .refine((v) => v.budgetMinBdt === undefined || v.budgetMaxBdt === undefined || v.budgetMinBdt <= v.budgetMaxBdt, {
    message: 'Minimum budget cannot be more than the maximum',
    path: ['budgetMinBdt'],
  });

// EP-083 POST /rfqs/{id}/distribution
export const RfqDistributionSchema = z.object({ sellerUserIds: z.array(id).min(1).max(50), rule: z.string().trim().max(200).optional() });

// EP-085 POST /rfqs/{id}/quotes
export const QuoteRequestSchema = z.object({ priceBdt: money.refine((v) => v > 0, 'Price must be more than 0'), scope: text(3000), assumptions: z.string().trim().max(2000).optional(), timelineDays: z.number().int().min(1).max(365), validUntil: dateOnly });

// ---------- Orders (FR-ORD-005..013) ----------

export const ORDER_STATUSES = ['draft', 'pending_payment', 'paid_confirmed', 'accepted', 'in_progress', 'delivered', 'completed', 'cancelled', 'disputed', 'refunded'] as const;
export const ORDER_ACTIONS = ['accept', 'decline', 'start', 'deliver', 'request_revision', 'confirm', 'cancel'] as const;

// EP-087 POST /orders
export const CreateOrderRequestSchema = z.object({
  listingId: id,
  packageName: z.string().trim().max(60).optional().describe('For package listings'),
  requirements: z.string().trim().max(3000).optional(),
  acceptTerms: z.literal(true, { message: 'Accept the listing terms and the platform fee notice to order' }),
});

// EP-088 GET /orders
export const OrderQuerySchema = z.object({ as: z.enum(['buyer', 'seller', 'all']).default('all'), status: z.enum(ORDER_STATUSES).optional() });

// EP-090 POST /orders/{id}/transition
export const OrderTransitionSchema = z
  .object({ action: z.enum(ORDER_ACTIONS), note: z.string().trim().max(2000).optional() })
  .refine((v) => !['decline', 'request_revision', 'cancel'].includes(v.action) || !!v.note, { message: 'Add a short note for this action', path: ['note'] });

// EP-095 POST /orders/{id}/disputes
export const DISPUTE_REASONS = ['not_delivered', 'not_as_described', 'quality', 'late', 'payment', 'other'] as const;
export const DisputeRequestSchema = z.object({ reasonCode: z.enum(DISPUTE_REASONS), details: text(3000) });

// EP-096 POST /ops/disputes/{id}/resolution
export const DisputeResolutionSchema = z
  .object({ outcome: z.enum(['release', 'refund_full', 'refund_partial']), refundBdt: money.optional(), note: text(1000) })
  .refine((v) => v.outcome !== 'refund_partial' || (v.refundBdt ?? 0) > 0, { message: 'Give the partial refund amount', path: ['refundBdt'] });

// EP-097 POST /orders/{id}/reviews
export const ReviewRequestSchema = z.object({ rating: z.number().int().min(1).max(5), body: z.string().trim().max(2000).optional() });

// ---------- Payments (FR-PAY-002..008, BR-008) ----------

// EP-099 POST /payments/intents (Idempotency-Key header required)
export const PaymentIntentRequestSchema = z.object({ orderId: id });
// DEMO only: what the simulated gateway page would send back.
export const SimulatePaymentSchema = z.object({ outcome: z.enum(['paid', 'failed']) });
// EP-101 POST /psp/{psp}/callbacks (body of the DEMO simulator; a real PSP has its own format)
export const PspCallbackSchema = z.object({ eventId: text(120), intentId: id, status: z.enum(['paid', 'failed', 'cancelled']), amountBdt: money, pspReference: text(120) });

// EP-108 refund decision by Finance (checker)
export const RefundDecisionSchema = z.object({ decision: z.enum(['approve', 'reject']), note: text(500) });
