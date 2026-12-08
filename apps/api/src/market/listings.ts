import {
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Inject,
  Injectable,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateListingRequestSchema,
  ListingContentSchema,
  ListingListSchema,
  ListingQuerySchema,
  ListingReportRequestSchema,
  ListingVersionRequestSchema,
  ModerationRequestSchema,
  ReportDecisionSchema,
} from '@uddoyktahub/contracts';
import { and, asc, avg, count, desc, eq, gte, ilike, inArray, lte, or, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import { categories, listingReports, listingVersions, listings, moderationActions, orders, organizations, reviews, savedListings, users } from '../db/schema/index.js';
import { AuthGuard, RequireRoles, type AuthContext, type AuthedRequest } from '../iam/auth.guard.js';
import { MarketPolicy, toNum } from './policy.js';

type Content = z.infer<typeof ListingContentSchema>;
type Listing = typeof listings.$inferSelect;
type Version = typeof listingVersions.$inferSelect;
/** Orders in these states lock a listing's material terms (FR-MKT-010). */
export const ACTIVE_ORDER = ['pending_payment', 'paid_confirmed', 'accepted', 'in_progress', 'delivered', 'disputed'];
const EDITABLE = ['draft', 'revision_requested'];
const STAFF = ['OPS', 'ADM', 'AUD'];

/** The lowest price a buyer can pay: the fixed price or the cheapest package. */
export const fromPrice = (v: Pick<Version, 'priceBdt' | 'packages'>) => {
  const pk = (v.packages as { priceBdt: number }[] | null) ?? [];
  const prices = [toNum(v.priceBdt), ...pk.map((p) => p.priceBdt)].filter((x): x is number => x !== null);
  return prices.length ? Math.min(...prices) : null;
};

/** Listings, search, moderation, saved listings and reports (FR-MKT-001..010; EP-070, EP-072..081). */
@Injectable()
export class ListingsService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly policy: MarketPolicy,
  ) {}

  /** EP-070 */
  async categories() {
    const rows = await this.db.select().from(categories).where(eq(categories.isActive, true)).orderBy(asc(categories.nameEn));
    return { items: rows.map((c) => ({ id: c.id, parentId: c.parentId, slug: c.slug, nameEn: c.nameEn, nameBn: c.nameBn, restricted: !!c.isRestricted })) };
  }

  private versionValues(listing: Pick<Listing, 'id' | 'orgId'>, version: number, c: Content, changeNote: string | null) {
    return {
      listingId: listing.id,
      orgId: listing.orgId,
      version,
      titleEn: c.titleEn,
      titleBn: c.titleBn,
      description: c.description,
      priceBdt: c.priceBdt !== undefined ? c.priceBdt.toFixed(2) : null,
      packages: c.packages ?? null,
      deliveryTerms: c.deliveryTerms,
      coverage: c.coverage,
      attributes: c.attributes ?? null,
      changeNote,
    };
  }

  /** EP-074: verified sellers only (BR-003), active category, starts as a draft. */
  async create(auth: AuthContext, body: z.infer<typeof CreateListingRequestSchema>, ip?: string) {
    const orgId = await this.policy.verifiedSellerOrg(auth.userId, auth.activeOrgId);
    if (!orgId) {
      await this.policy.log(auth, 'listing.create_refused', 'listing', null, { reason: 'seller not verified (BR-003)' }, ip, 'denied');
      throw new ForbiddenException('Your seller business must be verified before you can list (BR-003)');
    }
    const [cat] = await this.db.select().from(categories).where(eq(categories.id, body.categoryId));
    if (!cat?.isActive) throw new UnprocessableEntityException('Choose an active category');
    const row = await this.db.transaction(async (tx) => {
      const [l] = await tx.insert(listings).values({ orgId, sellerUserId: auth.userId, categoryId: cat.id, kind: body.kind, priceModel: body.content.priceModel, status: 'draft' }).returning();
      const [v] = await tx.insert(listingVersions).values(this.versionValues(l, 1, body.content, 'First version')).returning();
      const [done] = await tx.update(listings).set({ currentVersionId: v.id }).where(eq(listings.id, l.id)).returning();
      return done;
    });
    await this.policy.log(auth, 'listing.created', 'listing', row.id, { categoryId: cat.id, kind: body.kind }, ip);
    return this.manageView(row);
  }

  private async own(auth: AuthContext, id: string) {
    const [l] = await this.db.select().from(listings).where(eq(listings.id, id));
    if (!l) throw new NotFoundException('Listing not found');
    if (l.sellerUserId !== auth.userId) throw new ForbiddenException('Only the seller who owns this listing can change it');
    return l;
  }

  /**
   * EP-075: every change is a new version (FR-MKT-003). While orders are active, price, packages and delivery terms
   * are locked (FR-MKT-010). A change to a published listing goes back to moderation (working assumption, FR-MKT-004/005).
   */
  async newVersion(auth: AuthContext, id: string, body: z.infer<typeof ListingVersionRequestSchema>, ip?: string) {
    const l = await this.own(auth, id);
    if (['suspended', 'withdrawn', 'expired'].includes(l.status ?? '')) throw new UnprocessableEntityException(`A ${l.status} listing cannot be edited`);
    const [cur] = await this.db.select().from(listingVersions).where(eq(listingVersions.id, l.currentVersionId!));
    const c = body.content;
    const material =
      toNum(cur.priceBdt) !== (c.priceBdt ?? null) ||
      JSON.stringify(cur.packages ?? null) !== JSON.stringify(c.packages ?? null) ||
      cur.deliveryTerms !== c.deliveryTerms ||
      l.priceModel !== c.priceModel;
    if (material) {
      const [{ n }] = await this.db.select({ n: count() }).from(orders).where(and(eq(orders.listingId, id), inArray(orders.status, ACTIVE_ORDER)));
      if (n > 0) {
        await this.policy.log(auth, 'listing.version_refused', 'listing', id, { reason: 'material terms locked by active orders', activeOrders: n }, ip, 'denied');
        throw new ConflictException('Price, packages and delivery terms are locked while orders are active (FR-MKT-010)');
      }
    }
    const status = EDITABLE.includes(l.status ?? '') ? l.status : 'submitted';
    const row = await this.db.transaction(async (tx) => {
      const [v] = await tx.insert(listingVersions).values(this.versionValues(l, (cur.version ?? 1) + 1, c, body.changeNote)).returning();
      const [u] = await tx.update(listings).set({ currentVersionId: v.id, priceModel: c.priceModel, status, publishedAt: status === 'submitted' ? null : l.publishedAt }).where(eq(listings.id, id)).returning();
      return u;
    });
    await this.policy.log(auth, 'listing.version_saved', 'listing', id, { version: (cur.version ?? 1) + 1, material, status, changeNote: body.changeNote }, ip);
    return this.manageView(row);
  }

  /** EP-076 */
  async submit(auth: AuthContext, id: string, ip?: string) {
    const l = await this.own(auth, id);
    if (!EDITABLE.includes(l.status ?? '')) throw new UnprocessableEntityException(`A ${l.status} listing cannot be submitted`);
    if (!(await this.policy.verifiedSellerOrg(auth.userId, l.orgId))) throw new ForbiddenException('Your seller business is no longer verified (BR-003)');
    const [row] = await this.db.update(listings).set({ status: 'submitted' }).where(eq(listings.id, id)).returning();
    await this.policy.log(auth, 'listing.submitted', 'listing', id, {}, ip);
    return this.manageView(row);
  }

  /** EP-077: listings waiting for a decision, oldest first, plus counts of open reports. */
  async moderationQueue() {
    const rows = await this.db
      .select({ l: listings, v: listingVersions, seller: users.displayName, org: organizations.legalName })
      .from(listings)
      .innerJoin(listingVersions, eq(listingVersions.id, listings.currentVersionId))
      .leftJoin(users, eq(users.id, listings.sellerUserId))
      .leftJoin(organizations, eq(organizations.id, listings.orgId))
      .where(inArray(listings.status, ['submitted', 'in_review']))
      .orderBy(asc(listings.updatedAt));
    const [{ reports }] = await this.db.select({ reports: count() }).from(listingReports).where(eq(listingReports.status, 'open'));
    return {
      items: rows.map((r) => ({ id: r.l.id, status: r.l.status, version: r.v.version, titleEn: r.v.titleEn, titleBn: r.v.titleBn, changeNote: r.v.changeNote, seller: r.seller, orgName: r.org, submittedAt: r.l.updatedAt })),
      openReports: reports,
    };
  }

  /** EP-078: segregation of duties: operations can never decide on their own listing. Every decision has a reason. */
  async moderate(auth: AuthContext, id: string, body: z.infer<typeof ModerationRequestSchema>, ip?: string) {
    const [l] = await this.db.select().from(listings).where(eq(listings.id, id));
    if (!l) throw new NotFoundException('Listing not found');
    if (l.sellerUserId === auth.userId) throw new ForbiddenException('You cannot moderate your own listing');
    const allowed: Record<string, string[]> = {
      approve: ['submitted', 'in_review'],
      reject: ['submitted', 'in_review'],
      request_revision: ['submitted', 'in_review'],
      suspend: ['published', 'approved'],
      expire: ['published', 'approved', 'suspended'],
      reinstate: ['suspended'],
    };
    if (!allowed[body.action].includes(l.status ?? '')) throw new UnprocessableEntityException(`Cannot ${body.action.replace('_', ' ')} a ${l.status} listing`);
    if ((body.action === 'approve' || body.action === 'reinstate') && !(await this.policy.verifiedSellerOrg(l.sellerUserId!, l.orgId)))
      throw new UnprocessableEntityException('The seller business is not verified (BR-003)');
    const next: Record<string, string> = { approve: 'published', reject: 'withdrawn', request_revision: 'revision_requested', suspend: 'suspended', expire: 'expired', reinstate: 'published' };
    const status = next[body.action];
    const row = await this.db.transaction(async (tx) => {
      await tx.insert(moderationActions).values({ subjectType: 'listing', subjectId: id, action: body.action, actorId: auth.userId, reason: body.reason ?? 'approved' });
      const [u] = await tx
        .update(listings)
        .set({ status, publishedAt: status === 'published' ? (l.publishedAt && body.action === 'reinstate' ? l.publishedAt : new Date()) : l.publishedAt, expiresAt: body.action === 'expire' ? new Date() : l.expiresAt })
        .where(eq(listings.id, id))
        .returning();
      return u;
    });
    await this.policy.log(auth, `listing.${body.action}`, 'listing', id, { from: l.status, to: status, reason: body.reason }, ip);
    return this.manageView(row);
  }

  /** EP-072: published listings only. Search covers title, description and coverage (districts). */
  async search(q: z.infer<typeof ListingQuerySchema>) {
    const price = sql<number>`coalesce(${listingVersions.priceBdt}, (select min((p->>'priceBdt')::numeric) from jsonb_array_elements(coalesce(${listingVersions.packages}, '[]'::jsonb)) p))`;
    const where = and(
      eq(listings.status, 'published'),
      q.categoryId ? eq(listings.categoryId, q.categoryId) : undefined,
      q.kind ? eq(listings.kind, q.kind) : undefined,
      q.q ? or(ilike(listingVersions.titleEn, `%${q.q}%`), ilike(listingVersions.titleBn, `%${q.q}%`), ilike(listingVersions.description, `%${q.q}%`)) : undefined,
      q.location ? sql`exists (select 1 from unnest(${listingVersions.coverage}) c where c ilike ${q.location})` : undefined,
      q.minPrice !== undefined ? gte(price, q.minPrice) : undefined,
      q.maxPrice !== undefined ? lte(price, q.maxPrice) : undefined,
    );
    const base = this.db
      .select({ l: listings, v: listingVersions, seller: users.displayName, org: organizations.legalName })
      .from(listings)
      .innerJoin(listingVersions, eq(listingVersions.id, listings.currentVersionId))
      .leftJoin(users, eq(users.id, listings.sellerUserId))
      .leftJoin(organizations, eq(organizations.id, listings.orgId))
      .where(where);
    const [{ total }] = await this.db.select({ total: count() }).from(listings).innerJoin(listingVersions, eq(listingVersions.id, listings.currentVersionId)).where(where);
    const rows = await base.orderBy(desc(listings.publishedAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize);
    const ratings = await this.ratings(rows.map((r) => r.l.id));
    return {
      items: rows.map((r) => ({
        id: r.l.id,
        categoryId: r.l.categoryId,
        kind: r.l.kind ?? 'service',
        priceModel: r.l.priceModel ?? 'fixed',
        status: r.l.status ?? 'published',
        titleEn: r.v.titleEn ?? '',
        titleBn: r.v.titleBn ?? '',
        fromPriceBdt: fromPrice(r.v),
        coverage: r.v.coverage ?? [],
        seller: { userId: r.l.sellerUserId!, displayName: r.seller ?? 'Seller', orgName: r.org },
        rating: ratings.get(r.l.id) ?? { average: null, count: 0 },
      })),
      total,
      page: q.page,
      pageSize: q.pageSize,
    };
  }

  /** FR-ORD-013: published buyer reviews of orders placed on each listing. */
  private async ratings(ids: string[]) {
    const out = new Map<string, { average: number | null; count: number }>();
    if (!ids.length) return out;
    const rows = await this.db
      .select({ listingId: orders.listingId, avg: avg(reviews.rating), n: count() })
      .from(reviews)
      .innerJoin(orders, eq(orders.id, reviews.orderId))
      .where(and(inArray(orders.listingId, ids), eq(reviews.subjectUserId, orders.sellerUserId), eq(reviews.moderationStatus, 'published')))
      .groupBy(orders.listingId);
    for (const r of rows) out.set(r.listingId!, { average: r.avg ? Math.round(Number(r.avg) * 10) / 10 : null, count: r.n });
    return out;
  }

  /** EP-073: a published listing with its current version and the fee notice the buyer will accept (FR-MKT-008). */
  async publicDetail(id: string) {
    const [r] = await this.db
      .select({ l: listings, v: listingVersions, seller: users.displayName, org: organizations.legalName, orgStatus: organizations.status })
      .from(listings)
      .innerJoin(listingVersions, eq(listingVersions.id, listings.currentVersionId))
      .leftJoin(users, eq(users.id, listings.sellerUserId))
      .leftJoin(organizations, eq(organizations.id, listings.orgId))
      .where(and(eq(listings.id, id), eq(listings.status, 'published')));
    if (!r) throw new NotFoundException('Listing not found');
    const fee = await this.policy.currentFee(r.l.categoryId);
    const recent = await this.db
      .select({ rating: reviews.rating, body: reviews.body, at: reviews.createdAt })
      .from(reviews)
      .innerJoin(orders, eq(orders.id, reviews.orderId))
      .where(and(eq(orders.listingId, id), eq(reviews.subjectUserId, orders.sellerUserId), eq(reviews.moderationStatus, 'published')))
      .orderBy(desc(reviews.createdAt))
      .limit(10);
    return {
      ...this.versionView(r.l, r.v),
      seller: { userId: r.l.sellerUserId, displayName: r.seller, orgName: r.org, verified: r.orgStatus === 'verified' },
      rating: (await this.ratings([id])).get(id) ?? { average: null, count: 0 },
      reviews: recent,
      feeNotice: fee
        ? { basis: fee.basis, rate: fee.rate, note: 'Sample fee (working assumption, TBD-06). The seller pays this platform fee out of the order amount; the buyer pays the listed price.' }
        : null,
    };
  }

  private versionView(l: Listing, v: Version) {
    return {
      id: l.id,
      status: l.status,
      kind: l.kind,
      priceModel: l.priceModel,
      categoryId: l.categoryId,
      version: v.version,
      titleEn: v.titleEn,
      titleBn: v.titleBn,
      description: v.description,
      priceBdt: toNum(v.priceBdt),
      packages: v.packages ?? [],
      fromPriceBdt: fromPrice(v),
      deliveryTerms: v.deliveryTerms,
      coverage: v.coverage ?? [],
      attributes: v.attributes ?? {},
      publishedAt: l.publishedAt,
    };
  }

  private async manageView(l: Listing) {
    const versions = await this.db.select().from(listingVersions).where(eq(listingVersions.listingId, l.id)).orderBy(desc(listingVersions.version));
    const cur = versions.find((v) => v.id === l.currentVersionId) ?? versions[0];
    const decisions = await this.db.select({ action: moderationActions.action, reason: moderationActions.reason, at: moderationActions.createdAt }).from(moderationActions).where(and(eq(moderationActions.subjectType, 'listing'), eq(moderationActions.subjectId, l.id))).orderBy(desc(moderationActions.createdAt));
    return { ...this.versionView(l, cur), sellerUserId: l.sellerUserId, orgId: l.orgId, history: versions.map((v) => ({ version: v.version, changeNote: v.changeNote, at: v.createdAt })), moderation: decisions };
  }

  /** Seller / staff view of any listing, including drafts and the version history. */
  async manage(auth: AuthContext, id: string) {
    const [l] = await this.db.select().from(listings).where(eq(listings.id, id));
    if (!l) throw new NotFoundException('Listing not found');
    if (l.sellerUserId !== auth.userId && !STAFF.includes(auth.activeRole ?? '')) throw new ForbiddenException('Not your listing');
    return this.manageView(l);
  }

  async mine(auth: AuthContext) {
    const rows = await this.db.select({ l: listings, v: listingVersions }).from(listings).innerJoin(listingVersions, eq(listingVersions.id, listings.currentVersionId)).where(eq(listings.sellerUserId, auth.userId)).orderBy(desc(listings.updatedAt));
    return { items: rows.map((r) => this.versionView(r.l, r.v)) };
  }

  /** EP-079 */
  async save(auth: AuthContext, listingId: string, on: boolean) {
    if (on) {
      const [l] = await this.db.select({ id: listings.id }).from(listings).where(and(eq(listings.id, listingId), eq(listings.status, 'published')));
      if (!l) throw new NotFoundException('Listing not found');
      await this.db.insert(savedListings).values({ userId: auth.userId, listingId }).onConflictDoNothing();
    } else {
      await this.db.delete(savedListings).where(and(eq(savedListings.userId, auth.userId), eq(savedListings.listingId, listingId)));
    }
    return this.saved(auth);
  }

  async saved(auth: AuthContext) {
    const rows = await this.db.select({ id: savedListings.listingId }).from(savedListings).where(eq(savedListings.userId, auth.userId)).orderBy(desc(savedListings.createdAt));
    return { listingIds: rows.map((r) => r.id) };
  }

  /** EP-080: one open report per person and listing. */
  async report(auth: AuthContext, listingId: string, body: z.infer<typeof ListingReportRequestSchema>, ip?: string) {
    const [l] = await this.db.select().from(listings).where(eq(listings.id, listingId));
    if (!l) throw new NotFoundException('Listing not found');
    const open = await this.db.select({ id: listingReports.id }).from(listingReports).where(and(eq(listingReports.listingId, listingId), eq(listingReports.reporterId, auth.userId), eq(listingReports.status, 'open')));
    if (open.length) throw new ConflictException('You already reported this listing; operations are looking at it');
    const [row] = await this.db.insert(listingReports).values({ orgId: l.orgId, listingId, reporterId: auth.userId, reason: body.reason, details: body.details ?? null, status: 'open' }).returning();
    await this.policy.log(auth, 'listing.reported', 'listing', listingId, { reportId: row.id, reason: body.reason }, ip);
    return { id: row.id, status: row.status };
  }

  /** EP-081 */
  async reports(status = 'open') {
    const rows = await this.db
      .select({ id: listingReports.id, listingId: listingReports.listingId, reason: listingReports.reason, details: listingReports.details, status: listingReports.status, at: listingReports.createdAt, listingStatus: listings.status })
      .from(listingReports)
      .innerJoin(listings, eq(listings.id, listingReports.listingId))
      .where(eq(listingReports.status, status))
      .orderBy(asc(listingReports.createdAt));
    return { items: rows };
  }

  async decideReport(auth: AuthContext, id: string, body: z.infer<typeof ReportDecisionSchema>, ip?: string) {
    const [r] = await this.db.select().from(listingReports).where(eq(listingReports.id, id));
    if (!r) throw new NotFoundException('Report not found');
    if (r.status !== 'open') throw new UnprocessableEntityException('This report is already closed');
    await this.db.update(listingReports).set({ status: body.status }).where(eq(listingReports.id, id));
    await this.policy.log(auth, `listing.report_${body.status}`, 'listing', r.listingId, { reportId: id, note: body.note }, ip);
    return { id, status: body.status };
  }
}

@ApiTags('marketplace: listings')
@Controller()
export class ListingsController {
  constructor(private readonly svc: ListingsService) {}

  @Get('categories')
  @ApiOperation({ summary: 'Active category tree (EP-070, FR-MKT-001)' })
  categories() {
    return this.svc.categories();
  }

  @Get('listings')
  @ApiOperation({ summary: 'Public search over published listings (EP-072, FR-MKT-006)' })
  @ApiOkResponse({ schema: openapi(ListingListSchema) })
  search(@Query(new ZodPipe(ListingQuerySchema)) q: z.infer<typeof ListingQuerySchema>) {
    return this.svc.search(q);
  }

  @Get('listings/:id')
  @ApiOperation({ summary: 'Published listing with current version, reviews and fee notice (EP-073, FR-MKT-003/008)' })
  detail(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.svc.publicDetail(id);
  }

  @Get('listings/:id/manage')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Owner / operations view with version history and moderation decisions' })
  manage(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.svc.manage(req.auth, id);
  }

  @Get('me/listings')
  @UseGuards(AuthGuard)
  @RequireRoles('SEL')
  @ApiOperation({ summary: "The seller's own listings in every status" })
  mine(@Req() req: AuthedRequest) {
    return this.svc.mine(req.auth);
  }

  @Post('listings')
  @UseGuards(AuthGuard)
  @RequireRoles('SEL')
  @ApiOperation({ summary: 'Create a listing draft; verified sellers only (EP-074, FR-MKT-002, BR-003)' })
  @ApiBody({ schema: openapi(CreateListingRequestSchema) })
  create(@Req() req: AuthedRequest, @Body(new ZodPipe(CreateListingRequestSchema)) body: z.infer<typeof CreateListingRequestSchema>) {
    return this.svc.create(req.auth, body, req.ip);
  }

  @Post('listings/:id/versions')
  @UseGuards(AuthGuard)
  @RequireRoles('SEL')
  @ApiOperation({ summary: 'Save a new version; material terms locked while orders are active (EP-075, FR-MKT-003/004/010)' })
  @ApiBody({ schema: openapi(ListingVersionRequestSchema) })
  version(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(ListingVersionRequestSchema)) body: z.infer<typeof ListingVersionRequestSchema>) {
    return this.svc.newVersion(req.auth, id, body, req.ip);
  }

  @Post('listings/:id/submit')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @RequireRoles('SEL')
  @ApiOperation({ summary: 'Submit for moderation (EP-076, FR-MKT-005)' })
  submit(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.svc.submit(req.auth, id, req.ip);
  }

  @Get('ops/moderation')
  @UseGuards(AuthGuard)
  @RequireRoles('OPS', 'ADM', 'AUD')
  @ApiOperation({ summary: 'Moderation queue (EP-077, FR-MKT-005, FR-ADM-003)' })
  queue() {
    return this.svc.moderationQueue();
  }

  @Post('ops/moderation/listing/:id')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @RequireRoles('OPS')
  @ApiOperation({ summary: 'Approve / reject / request revision / suspend / expire / reinstate a listing (EP-078, FR-MKT-005)' })
  @ApiBody({ schema: openapi(ModerationRequestSchema) })
  moderate(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(ModerationRequestSchema)) body: z.infer<typeof ModerationRequestSchema>) {
    return this.svc.moderate(req.auth, id, body, req.ip);
  }

  @Get('me/saved-listings')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Saved listings (FR-MKT-007)' })
  saved(@Req() req: AuthedRequest) {
    return this.svc.saved(req.auth);
  }

  @Put('me/saved-listings/:listingId')
  @UseGuards(AuthGuard)
  @RequireRoles('BUY', 'ENT', 'SME')
  @ApiOperation({ summary: 'Save a listing (EP-079, FR-MKT-007)' })
  saveOn(@Req() req: AuthedRequest, @Param('listingId', new ParseUUIDPipe()) id: string) {
    return this.svc.save(req.auth, id, true);
  }

  @Delete('me/saved-listings/:listingId')
  @UseGuards(AuthGuard)
  @RequireRoles('BUY', 'ENT', 'SME')
  @ApiOperation({ summary: 'Unsave a listing (EP-079)' })
  saveOff(@Req() req: AuthedRequest, @Param('listingId', new ParseUUIDPipe()) id: string) {
    return this.svc.save(req.auth, id, false);
  }

  @Post('listings/:id/reports')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Report a listing (EP-080, FR-MKT-009); one open report per person' })
  @ApiBody({ schema: openapi(ListingReportRequestSchema) })
  report(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(ListingReportRequestSchema)) body: z.infer<typeof ListingReportRequestSchema>) {
    return this.svc.report(req.auth, id, body, req.ip);
  }

  @Get('ops/reports')
  @UseGuards(AuthGuard)
  @RequireRoles('OPS', 'ADM', 'AUD')
  @ApiOperation({ summary: 'Reports queue (EP-081, FR-MKT-009)' })
  reports(@Query('status') status?: string) {
    return this.svc.reports(status);
  }

  @Post('ops/reports/:id')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @RequireRoles('OPS')
  @ApiOperation({ summary: 'Close a report as actioned or dismissed, with a note (FR-MKT-009)' })
  @ApiBody({ schema: openapi(ReportDecisionSchema) })
  decideReport(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(ReportDecisionSchema)) body: z.infer<typeof ReportDecisionSchema>) {
    return this.svc.decideReport(req.auth, id, body, req.ip);
  }
}
