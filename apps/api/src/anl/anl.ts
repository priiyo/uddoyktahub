import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Inject,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DASHBOARD_IDS, ExportRequestSchema } from '@uddoyktahub/contracts';
import { sql, type SQL } from 'drizzle-orm';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import { reportExports, securityAlerts } from '../db/schema/index.js';
import { AuditService } from '../iam/audit.service.js';
import {
  AuthGuard,
  RequireRoles,
  type AuthContext,
  type AuthedRequest,
} from '../iam/auth.guard.js';
import { IamModule } from '../iam/iam.module.js';

type Widget = {
  key: string;
  label: string;
  value: number | string | null;
  unit?: 'count' | 'BDT' | '%';
  note?: string;
};
type Spec = {
  name: string;
  roles: string[];
  status?: 'placeholder';
  note?: string;
  widgets: (a: AuthContext) => Promise<Widget[]>;
};
type Range = { from?: string; to?: string };

/** FR-ANL-006 small-number suppression: groups smaller than this show "<5". SAMPLE threshold until approved. */
export const K_ANON = 5;
/** Exports bigger than this raise a security alert (FR-GOV-005). SAMPLE threshold. */
const BULK_EXPORT_ROWS = 1000;
const LIVE_ORDER = [
  'paid_confirmed',
  'accepted',
  'in_progress',
  'delivered',
  'completed',
];

/**
 * One dashboard framework for D01-D20 (App F, FR-ANL-001): each dashboard lists the roles that may open it and
 * computes its tiles from live records, scoped to the caller (own records, own organization, or platform for staff).
 * GMV is always reported apart from fee revenue (FR-PAY-010). D08/D17 are App F-only placeholders (Boss, 07 Dec);
 * D18/D20 show only what the API itself can see.
 */
@Injectable()
export class AnlService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly audit: AuditService,
  ) {}

  private async rows<T>(q: SQL) {
    return (await this.db.execute(q)).rows as T[];
  }
  private async n(q: SQL) {
    const [r] = await this.rows<{ n: string | number | null }>(q);
    return Number(r?.n ?? 0);
  }
  private c(
    key: string,
    label: string,
    q: SQL,
    unit: Widget['unit'] = 'count',
    note?: string,
  ) {
    return this.n(q).then(
      (value) => ({ key, label, value, unit, note }) as Widget,
    );
  }

  private orgOf(a: AuthContext) {
    if (!a.activeOrgId)
      throw new ForbiddenException('Switch to your organization first');
    return a.activeOrgId;
  }

  /** Net amount of a ledger entry type (credits minus reversing debits, or debits for captures). */
  private ledger(type: string, where: SQL = sql`true`) {
    return sql`select coalesce(sum(case when direction = 'credit' then amount_bdt else -amount_bdt end), 0) * ${type === 'payment_captured' ? -1 : 1} as n from ledger_entries l where entry_type = ${type} and ${where}`;
  }

  readonly specs: Record<string, Spec> = {
    D01: {
      name: 'Super Admin',
      roles: ['ADM', 'AUD'],
      widgets: () =>
        Promise.all([
          this.c('users', 'Accounts', sql`select count(*) n from users`),
          this.c(
            'active',
            'Active accounts',
            sql`select count(*) n from users where status = 'active'`,
          ),
          this.c(
            'restricted',
            'Suspended or restricted',
            sql`select count(*) n from users where status in ('suspended', 'restricted')`,
          ),
          this.c(
            'approvals',
            'Approvals waiting',
            sql`select count(*) n from approval_requests where status = 'pending'`,
          ),
          this.c(
            'dataRequests',
            'Open data requests',
            sql`select count(*) n from data_requests where status = 'submitted'`,
          ),
          this.c(
            'alerts',
            'Open security alerts',
            sql`select count(*) n from security_alerts where status = 'open'`,
          ),
        ]),
    },
    D02: {
      name: 'Operations & Governance',
      roles: ['OPS', 'ADM', 'AUD'],
      widgets: () =>
        Promise.all([
          this.c(
            'verifications',
            'Verifications waiting',
            sql`select count(*) n from verification_cases where status in ('pending', 'in_review')`,
          ),
          this.c(
            'listings',
            'Listings to review',
            sql`select count(*) n from listings where status in ('submitted', 'in_review')`,
          ),
          this.c(
            'reports',
            'Open listing reports',
            sql`select count(*) n from listing_reports where status = 'open'`,
          ),
          this.c(
            'disputes',
            'Open disputes',
            sql`select count(*) n from disputes where status in ('open', 'under_review')`,
          ),
          this.c(
            'lateSellers',
            'Seller replies overdue',
            sql`select count(*) n from orders where status = 'paid_confirmed' and response_due_at < now()`,
          ),
        ]),
    },
    D03: {
      name: 'Institution / Programme',
      roles: ['INS'],
      widgets: (a) => {
        const org = this.orgOf(a);
        return Promise.all([
          this.c(
            'programmes',
            'Programmes',
            sql`select count(*) n from programmes where org_id = ${org}`,
          ),
          this.c(
            'openCohorts',
            'Open cohorts',
            sql`select count(*) n from cohorts where org_id = ${org} and status = 'open'`,
          ),
          this.c(
            'learners',
            'Learners enrolled',
            sql`select count(distinct user_id) n from enrolments where org_id = ${org} and status in ('enrolled', 'completed')`,
          ),
          this.c(
            'completed',
            'Completed',
            sql`select count(*) n from enrolments where org_id = ${org} and status = 'completed'`,
          ),
          this.c(
            'certificates',
            'Certificates issued',
            sql`select count(*) n from certificates where org_id = ${org} and revoked_at is null`,
          ),
          this.c(
            'earning',
            'Learners with a verified sale',
            sql`select count(distinct e.user_id) n from enrolments e join entrepreneur_profiles p on p.user_id = e.user_id join milestone_events m on m.profile_id = p.id and m.kind = 'first_verified_revenue' where e.org_id = ${org}`,
          ),
        ]);
      },
    },
    D04: {
      name: 'Trainer / Mentor',
      roles: ['TRN'],
      widgets: (a) =>
        Promise.all([
          this.c(
            'cohorts',
            'My cohorts',
            sql`select count(distinct cohort_id) n from cohort_staff where user_id = ${a.userId}`,
          ),
          this.c(
            'learners',
            'My learners',
            sql`select count(distinct e.user_id) n from enrolments e join cohort_staff s on s.cohort_id = e.cohort_id where s.user_id = ${a.userId} and e.status in ('enrolled', 'completed')`,
          ),
          this.c(
            'toMark',
            'Work to mark',
            sql`select count(*) n from assessment_attempts t join enrolments e on e.id = t.enrolment_id join cohort_staff s on s.cohort_id = e.cohort_id where s.user_id = ${a.userId} and t.status = 'submitted'`,
          ),
          this.c(
            'sessions',
            'Upcoming mentor sessions',
            sql`select count(*) n from mentorship_sessions ms join mentor_profiles mp on mp.id = ms.mentor_id where mp.user_id = ${a.userId} and ms.status in ('requested', 'confirmed') and ms.scheduled_at > now()`,
          ),
          this.c(
            'offers',
            'Offers waiting for my review',
            sql`select count(*) n from offers o join business_workspaces w on w.id = o.workspace_id where o.status = 'submitted' and w.owner_user_id in (select ms.mentee_user_id from mentorship_sessions ms join mentor_profiles mp on mp.id = ms.mentor_id where mp.user_id = ${a.userId} and ms.status in ('confirmed', 'completed'))`,
          ),
        ]),
    },
    D05: {
      name: 'Learner / Student',
      roles: ['ENT'],
      widgets: (a) =>
        Promise.all([
          this.c(
            'active',
            'Courses in progress',
            sql`select count(*) n from enrolments where user_id = ${a.userId} and status = 'enrolled'`,
          ),
          this.c(
            'completed',
            'Courses completed',
            sql`select count(*) n from enrolments where user_id = ${a.userId} and status = 'completed'`,
          ),
          this.c(
            'lessons',
            'Lessons done',
            sql`select count(*) n from lesson_progress lp join enrolments e on e.id = lp.enrolment_id where e.user_id = ${a.userId} and lp.completed_at is not null`,
          ),
          this.c(
            'certificates',
            'Certificates',
            sql`select count(*) n from certificates c join enrolments e on e.id = c.enrolment_id where e.user_id = ${a.userId} and c.revoked_at is null`,
          ),
        ]),
    },
    D06: {
      name: 'Entrepreneur',
      roles: ['ENT'],
      widgets: (a) =>
        Promise.all([
          this.c(
            'readiness',
            'Readiness score',
            sql`select ra.score n from readiness_assessments ra join entrepreneur_profiles p on p.id = ra.profile_id where p.user_id = ${a.userId} order by ra.created_at desc limit 1`,
            '%',
            'Criteria are a working assumption',
          ),
          this.c(
            'tasks',
            'Open action tasks',
            sql`select count(*) n from action_tasks t join action_plans ap on ap.id = t.plan_id join entrepreneur_profiles p on p.id = ap.profile_id where p.user_id = ${a.userId} and t.state <> 'done'`,
          ),
          this.c(
            'offers',
            'Approved offers',
            sql`select count(*) n from offers o join business_workspaces w on w.id = o.workspace_id where w.owner_user_id = ${a.userId} and o.status = 'approved'`,
          ),
          this.c(
            'milestones',
            'Milestones reached',
            sql`select count(*) n from milestone_events m join entrepreneur_profiles p on p.id = m.profile_id where p.user_id = ${a.userId}`,
          ),
        ]),
    },
    D07: {
      name: 'Freelancer',
      roles: ['SEL'],
      widgets: (a) =>
        Promise.all([
          ...this.sellerTiles(a),
          this.c(
            'quotes',
            'Quotes waiting for buyers',
            sql`select count(*) n from quotes where seller_user_id = ${a.userId} and status = 'submitted'`,
          ),
          this.c(
            'invites',
            'RFQ invitations',
            sql`select count(*) n from rfq_invitations where seller_user_id = ${a.userId}`,
          ),
        ]),
    },
    D08: {
      name: 'SME / Business Owner',
      roles: ['SME'],
      status: 'placeholder',
      note: 'Appendix F only: SME operations have no SRS requirement (kept as a labelled placeholder).',
      widgets: async (a) => [
        await this.c(
          'readiness',
          'Latest digital readiness score',
          sql`select score n from sme_readiness_checks where org_id = ${this.orgOf(a)} order by created_at desc limit 1`,
          '%',
          'Scoring is a working assumption',
        ),
      ],
    },
    D09: {
      name: 'Business Studio',
      roles: ['ENT', 'SME'],
      widgets: (a) =>
        Promise.all([
          this.c(
            'workspaces',
            'Workspaces',
            sql`select count(*) n from business_workspaces where owner_user_id = ${a.userId}`,
          ),
          this.c(
            'draftOffers',
            'Offers in draft',
            sql`select count(*) n from offers o join business_workspaces w on w.id = o.workspace_id where w.owner_user_id = ${a.userId} and o.status in ('draft', 'returned')`,
          ),
          this.c(
            'approvedOffers',
            'Offers approved',
            sql`select count(*) n from offers o join business_workspaces w on w.id = o.workspace_id where w.owner_user_id = ${a.userId} and o.status = 'approved'`,
          ),
          this.c(
            'tasksDone',
            'Launch tasks done',
            sql`select coalesce(round(100.0 * count(*) filter (where t.state = 'done') / nullif(count(*), 0)), 0) n from launch_tasks t join business_workspaces w on w.id = t.workspace_id where w.owner_user_id = ${a.userId}`,
            '%',
          ),
          this.c(
            'public',
            'Public profiles',
            sql`select count(*) n from business_workspaces where owner_user_id = ${a.userId} and is_public`,
          ),
        ]),
    },
    D10: {
      name: 'Marketplace / Seller',
      roles: ['SEL'],
      widgets: (a) => Promise.all(this.sellerTiles(a)),
    },
    D11: {
      name: 'Buyer / Corporate',
      roles: ['BUY'],
      widgets: (a) =>
        Promise.all([
          this.c(
            'rfqs',
            'Open RFQs',
            sql`select count(*) n from rfqs where buyer_user_id = ${a.userId} and status in ('open', 'distributed', 'quoted')`,
          ),
          this.c(
            'quotes',
            'Quotes to compare',
            sql`select count(*) n from quotes q join rfqs r on r.id = q.rfq_id where r.buyer_user_id = ${a.userId} and q.status = 'submitted'`,
          ),
          this.c(
            'active',
            'Orders in progress',
            sql`select count(*) n from orders where buyer_user_id = ${a.userId} and status in ('pending_payment', 'paid_confirmed', 'accepted', 'in_progress', 'delivered')`,
          ),
          this.c(
            'completed',
            'Orders completed',
            sql`select count(*) n from orders where buyer_user_id = ${a.userId} and status = 'completed'`,
          ),
          this.c(
            'spend',
            'Paid through the platform',
            sql`select coalesce(sum(amount_bdt), 0) n from orders where buyer_user_id = ${a.userId} and status in (${sql.join(
              LIVE_ORDER.map((s) => sql`${s}`),
              sql`, `,
            )})`,
            'BDT',
          ),
        ]),
    },
    D12: {
      name: 'Incubation & Accelerator',
      roles: ['INS', 'ENT', 'ADM'],
      note: 'Appendix feature: rules are working assumptions until AP-05 is decided.',
      widgets: (a) => {
        const scope =
          a.activeRole === 'INS'
            ? sql`org_id = ${this.orgOf(a)}`
            : a.activeRole === 'ENT'
              ? sql`applicant_user_id = ${a.userId}`
              : sql`true`;
        return Promise.all(
          (['submitted', 'shortlisted', 'accepted', 'rejected'] as const).map(
            (s) =>
              this.c(
                s,
                `Applications ${s}`,
                sql`select count(*) n from incubation_applications where ${scope} and status = ${s}`,
              ),
          ),
        );
      },
    },
    D13: {
      name: 'Payment & Finance',
      roles: ['FIN', 'AUD', 'ADM'],
      widgets: () =>
        Promise.all([
          this.c(
            'gmv',
            'GMV (payments captured)',
            this.ledger('payment_captured'),
            'BDT',
            'GMV is not revenue (FR-PAY-010)',
          ),
          this.c(
            'feeRevenue',
            'Fee and subscription revenue',
            this.ledger('platform_fee'),
            'BDT',
          ),
          this.c(
            'refundsWaiting',
            'Refunds waiting for a checker',
            sql`select count(*) n from refunds where status = 'requested'`,
          ),
          this.c(
            'refunded',
            'Refunded',
            sql`select coalesce(sum(amount_bdt), 0) n from refunds where status = 'completed'`,
            'BDT',
          ),
          this.c(
            'subscriptions',
            'Active subscriptions',
            sql`select count(*) n from subscriptions where status = 'active'`,
          ),
          this.c(
            'feeChanges',
            'Fee changes waiting',
            sql`select count(*) n from approval_requests where action = 'fee_change' and status = 'pending'`,
          ),
        ]),
    },
    D14: {
      name: 'Customer Support',
      roles: ['SUP', 'ADM'],
      widgets: () =>
        Promise.all([
          this.c(
            'open',
            'Open tickets',
            sql`select count(*) n from support_tickets where status not in ('resolved', 'closed')`,
          ),
          this.c(
            'overdue',
            'Past response target',
            sql`select count(*) n from support_tickets where status not in ('resolved', 'closed') and sla_due_at < now()`,
            'count',
            'Targets are a working assumption (TBD-08)',
          ),
          this.c(
            'urgent',
            'Open S1/S2',
            sql`select count(*) n from support_tickets where status not in ('resolved', 'closed') and severity in ('S1', 'S2')`,
          ),
          this.c(
            'resolved7d',
            'Resolved in 7 days',
            sql`select count(*) n from support_tickets where resolved_at > now() - interval '7 days'`,
          ),
        ]),
    },
    D15: {
      name: 'Analytics & Impact',
      roles: ['ADM', 'AUD', 'INS'],
      widgets: async (a) => {
        const f = await this.funnel(a, {});
        const tiles: Widget[] = f.stages.map((s) => ({
          key: s.key,
          label: s.label,
          value: s.users,
          unit: 'count',
        }));
        if (a.activeRole !== 'INS')
          tiles.push(
            await this.c(
              'gmv',
              'GMV',
              this.ledger('payment_captured'),
              'BDT',
              'GMV is not revenue',
            ),
            await this.c(
              'revenue',
              'Revenue',
              this.ledger('platform_fee'),
              'BDT',
            ),
          );
        return tiles;
      },
    },
    D16: {
      name: 'Content & Knowledge',
      roles: ['ADM', 'TRN'],
      widgets: () =>
        Promise.all([
          this.c(
            'published',
            'Published courses',
            sql`select count(*) n from courses where status = 'published'`,
          ),
          this.c(
            'inReview',
            'Course versions in review',
            sql`select count(*) n from course_versions where status = 'in_review'`,
          ),
          this.c(
            'drafts',
            'Course drafts',
            sql`select count(*) n from course_versions where status = 'draft'`,
          ),
          this.c(
            'templates',
            'Business Studio templates',
            sql`select count(*) n from content_templates`,
          ),
        ]),
    },
    D17: {
      name: 'Marketing & Engagement',
      roles: ['ADM'],
      status: 'placeholder',
      note: 'Appendix F only: campaigns, leads and events have no SRS requirement (kept as a labelled placeholder).',
      widgets: async () => [],
    },
    D18: {
      name: 'API & Integration Monitoring',
      roles: ['ADM'],
      widgets: () =>
        Promise.all([
          this.c(
            'callbacks',
            'Gateway callbacks (24 h)',
            sql`select count(*) n from psp_callback_events where received_at > now() - interval '24 hours'`,
            'count',
            'DEMO gateway',
          ),
          this.c(
            'badSignatures',
            'Rejected signatures (24 h)',
            sql`select count(*) n from psp_callback_events where received_at > now() - interval '24 hours' and not signature_valid`,
          ),
          this.c(
            'messagesFailed',
            'SMS/email failed',
            sql`select count(*) n from outbound_messages where status = 'failed'`,
            'count',
            'No SMS/email provider yet',
          ),
          this.c(
            'ai',
            'AI requests (24 h)',
            sql`select count(*) n from ai_requests where created_at > now() - interval '24 hours'`,
            'count',
            'DEMO AI provider',
          ),
        ]),
    },
    D19: {
      name: 'Security & Audit',
      roles: ['AUD', 'ADM'],
      widgets: () =>
        Promise.all([
          this.c(
            'denied',
            'Access denied (24 h)',
            sql`select count(*) n from audit_events where outcome = 'denied' and created_at > now() - interval '24 hours'`,
          ),
          this.c(
            'events',
            'Audit events (24 h)',
            sql`select count(*) n from audit_events where created_at > now() - interval '24 hours'`,
          ),
          this.c(
            'alerts',
            'Open security alerts',
            sql`select count(*) n from security_alerts where status = 'open'`,
          ),
          this.c(
            'holds',
            'Active legal holds',
            sql`select count(*) n from legal_holds where released_at is null`,
          ),
          this.c(
            'roleRequests',
            'Privileged role requests waiting',
            sql`select count(*) n from approval_requests where action = 'role_grant' and status = 'pending'`,
          ),
        ]),
    },
    D20: {
      name: 'System & DevOps',
      roles: ['ADM'],
      status: 'placeholder',
      note: 'Infrastructure metrics come from the hosting provider, not this API (SRS §9.3-9.4, no FR).',
      widgets: () =>
        Promise.all([
          this.c('db', 'Database reachable', sql`select 1 n`),
          this.c(
            'migrations',
            'Database migrations applied',
            sql`select count(*) n from drizzle.__drizzle_migrations`,
          ),
        ]),
    },
  };

  private sellerTiles(a: AuthContext) {
    const mine = sql`l.order_id in (select id from orders where seller_user_id = ${a.userId})`;
    return [
      this.c(
        'published',
        'Live listings',
        sql`select count(*) n from listings where seller_user_id = ${a.userId} and status = 'published'`,
      ),
      this.c(
        'drafts',
        'Listings in draft or review',
        sql`select count(*) n from listings where seller_user_id = ${a.userId} and status in ('draft', 'submitted', 'in_review', 'revision_requested')`,
      ),
      this.c(
        'toRespond',
        'Orders waiting for you',
        sql`select count(*) n from orders where seller_user_id = ${a.userId} and status = 'paid_confirmed'`,
      ),
      this.c(
        'inProgress',
        'Orders in progress',
        sql`select count(*) n from orders where seller_user_id = ${a.userId} and status in ('accepted', 'in_progress', 'delivered')`,
      ),
      this.c(
        'completed',
        'Orders completed',
        sql`select count(*) n from orders where seller_user_id = ${a.userId} and status = 'completed'`,
      ),
      this.c(
        'fees',
        'Platform fees recorded',
        this.ledger('platform_fee', mine),
        'BDT',
        'Records only: no wallet or payout (BR-012)',
      ),
      this.c(
        'payable',
        'Payable to you (record)',
        this.ledger('seller_payable', mine),
        'BDT',
        'Records only: no wallet or payout (BR-012)',
      ),
    ];
  }

  /** EP-132 (FR-ANL-001): only roles allowed for the dashboard get it, and only their scope. */
  async dashboard(a: AuthContext, id: string) {
    const spec = this.specs[id];
    if (!spec) throw new NotFoundException('Dashboard not found');
    if (!spec.roles.includes(a.activeRole ?? ''))
      throw new ForbiddenException(
        'Your active role cannot open this dashboard',
      );
    return {
      id,
      name: spec.name,
      status: spec.status ?? 'live',
      note: spec.note,
      at: new Date(),
      widgets: await spec.widgets(a),
    };
  }

  /** Which dashboards the active role can open. */
  mine(a: AuthContext) {
    return {
      items: DASHBOARD_IDS.filter((id) =>
        this.specs[id].roles.includes(a.activeRole ?? ''),
      ).map((id) => ({
        id,
        name: this.specs[id].name,
        status: this.specs[id].status ?? 'live',
      })),
    };
  }

  private range(r: Range, col: SQL) {
    return sql`${r.from ? sql`${col} >= ${new Date(r.from)}` : sql`true`} and ${r.to ? sql`${col} <= ${new Date(r.to)}` : sql`true`}`;
  }

  /** EP-133 (FR-ANL-002): registration to first verified sale, distinct people per stage. INS = its own learners. */
  async funnel(a: AuthContext, r: Range) {
    const people =
      a.activeRole === 'INS'
        ? sql`(select user_id from enrolments where org_id = ${this.orgOf(a)})`
        : sql`(select id from users)`;
    const reg = this.range(r, sql`u.created_at`);
    const stages: [string, string, SQL][] = [
      [
        'registered',
        'Registered',
        sql`select count(*) n from users u where u.id in ${people} and ${reg}`,
      ],
      [
        'onboarded',
        'Finished onboarding',
        sql`select count(*) n from users u join entrepreneur_profiles p on p.user_id = u.id and p.onboarding_state = 'completed' where u.id in ${people} and ${reg}`,
      ],
      [
        'enrolled',
        'Joined a course',
        sql`select count(distinct u.id) n from users u join enrolments e on e.user_id = u.id where u.id in ${people} and ${reg}`,
      ],
      [
        'offer',
        'Offer approved',
        sql`select count(distinct u.id) n from users u join business_workspaces w on w.owner_user_id = u.id join offers o on o.workspace_id = w.id and o.status = 'approved' where u.id in ${people} and ${reg}`,
      ],
      [
        'listed',
        'Listing live',
        sql`select count(distinct u.id) n from users u join listings l on l.seller_user_id = u.id and l.status = 'published' where u.id in ${people} and ${reg}`,
      ],
      [
        'firstSale',
        'First verified sale',
        sql`select count(distinct u.id) n from users u join orders o on o.seller_user_id = u.id and o.status in (${sql.join(
          LIVE_ORDER.map((s) => sql`${s}`),
          sql`, `,
        )}) where u.id in ${people} and ${reg}`,
      ],
    ];
    const counts = await Promise.all(stages.map(([, , q]) => this.n(q)));
    return {
      scope: a.activeRole === 'INS' ? 'organization' : 'platform',
      from: r.from ?? null,
      to: r.to ?? null,
      stages: stages.map(([key, label], i) => ({
        key,
        label,
        users: counts[i],
        ofPrevious:
          i && counts[i - 1]
            ? Math.round((100 * counts[i]) / counts[i - 1])
            : null,
      })),
    };
  }

  /** EP-134 (FR-ANL-003): per cohort outcomes; INS sees its own cohorts only. */
  async cohorts(a: AuthContext) {
    const scope =
      a.activeRole === 'INS' ? sql`c.org_id = ${this.orgOf(a)}` : sql`true`;
    const rows = await this.rows<Record<string, string | number | null>>(sql`
      select c.id, c.name, c.status, o.trading_name as org, c.seats,
        count(distinct e.user_id) filter (where e.status in ('enrolled', 'completed')) as enrolled,
        count(distinct e.user_id) filter (where e.status = 'completed') as completed,
        count(distinct cert.id) filter (where cert.revoked_at is null) as certificates,
        count(distinct l.seller_user_id) as listed,
        count(distinct m.profile_id) as earning
      from cohorts c
      left join organizations o on o.id = c.org_id
      left join enrolments e on e.cohort_id = c.id
      left join certificates cert on cert.enrolment_id = e.id
      left join listings l on l.seller_user_id = e.user_id and l.status = 'published'
      left join entrepreneur_profiles p on p.user_id = e.user_id
      left join milestone_events m on m.profile_id = p.id and m.kind = 'first_verified_revenue'
      where ${scope}
      group by c.id, o.trading_name order by c.created_at desc`);
    return {
      items: rows.map((r) => ({
        id: r.id,
        name: r.name,
        org: r.org,
        status: r.status,
        seats: r.seats,
        enrolled: Number(r.enrolled),
        completed: Number(r.completed),
        certificates: Number(r.certificates),
        listed: Number(r.listed),
        withVerifiedSale: Number(r.earning),
      })),
    };
  }

  /** EP-135 (FR-ANL-004): supply, demand and fulfilment; GMV apart from revenue. */
  async marketplace(r: Range) {
    const listings = await this.rows<{ status: string; n: string }>(
      sql`select status, count(*) n from listings group by status`,
    );
    const orders = await this.rows<{ status: string; n: string }>(
      sql`select status, count(*) n from orders where ${this.range(r, sql`created_at`)} group by status`,
    );
    const rfqs = await this.rows<{ status: string; n: string }>(
      sql`select status, count(*) n from rfqs where ${this.range(r, sql`created_at`)} group by status`,
    );
    const byCategory = await this.rows<{
      category: string;
      listings: string;
      orders: string;
    }>(sql`
      select coalesce(c.name_en, 'Uncategorised') category, count(distinct l.id) filter (where l.status = 'published') listings, count(distinct o.id) orders
      from categories c left join listings l on l.category_id = c.id left join orders o on o.listing_id = l.id group by c.name_en order by 3 desc, 2 desc`);
    const [fulfil] = await this.rows<{ days: string | null }>(sql`
      select round(avg(extract(epoch from (h.created_at - p.created_at)) / 86400)::numeric, 1) days
      from order_status_history h join order_status_history p on p.order_id = h.order_id and p.to_status = 'paid_confirmed' where h.to_status = 'completed'`);
    const obj = (rows: { status: string; n: string }[]) =>
      Object.fromEntries(rows.map((x) => [x.status, Number(x.n)]));
    return {
      listings: obj(listings),
      rfqs: obj(rfqs),
      orders: obj(orders),
      byCategory: byCategory.map((x) => ({
        category: x.category,
        liveListings: Number(x.listings),
        orders: Number(x.orders),
      })),
      avgDaysPaidToCompleted:
        fulfil?.days === null || fulfil?.days === undefined
          ? null
          : Number(fulfil.days),
      gmvBdt: await this.n(
        this.ledger('payment_captured', this.range(r, sql`l.created_at`)),
      ),
      revenueBdt: await this.n(
        this.ledger('platform_fee', this.range(r, sql`l.created_at`)),
      ),
      note: 'GMV is the value paid through the platform; it is not platform revenue (FR-PAY-010).',
    };
  }

  /** EP-137 (FR-ANL-006): aggregated by programme, groups under K_ANON suppressed. */
  async impact(a: AuthContext) {
    const scope =
      a.activeRole === 'INS' ? sql`pr.org_id = ${this.orgOf(a)}` : sql`true`;
    const rows = await this.rows<Record<string, string>>(sql`
      select pr.id, pr.name, o.trading_name org,
        count(distinct e.user_id) learners,
        count(distinct e.user_id) filter (where e.status = 'completed') completed,
        count(distinct l.seller_user_id) listed,
        count(distinct m.profile_id) earning,
        coalesce(sum(distinct ord.amount_bdt) filter (where ord.status in (${sql.join(
          LIVE_ORDER.map((s) => sql`${s}`),
          sql`, `,
        )})), 0) sales
      from programmes pr
      left join organizations o on o.id = pr.org_id
      left join cohorts c on c.programme_id = pr.id
      left join enrolments e on e.cohort_id = c.id
      left join listings l on l.seller_user_id = e.user_id and l.status = 'published'
      left join entrepreneur_profiles p on p.user_id = e.user_id
      left join milestone_events m on m.profile_id = p.id and m.kind = 'first_verified_revenue'
      left join orders ord on ord.seller_user_id = e.user_id
      where ${scope} and pr.status in ('approved', 'active', 'closed')
      group by pr.id, o.trading_name`);
    const k = (v: string | number) =>
      Number(v) > 0 && Number(v) < K_ANON ? `<${K_ANON}` : Number(v);
    return {
      kThreshold: K_ANON,
      note: `Aggregated only; any group under ${K_ANON} people is shown as "<${K_ANON}" (SAMPLE threshold, FR-ANL-006).`,
      items: rows.map((r) => {
        const small = Number(r.learners) < K_ANON;
        return {
          programmeId: r.id,
          programme: r.name,
          org: r.org,
          learners: k(r.learners),
          completed: k(r.completed),
          withLiveListing: k(r.listed),
          withVerifiedSale: k(r.earning),
          verifiedSalesBdt: small ? null : Number(r.sales),
        };
      }),
    };
  }

  /** EP-136 (FR-ANL-005, FR-GOV-005): CSV of an authorised report; logged; big exports raise an alert. */
  async export(
    a: AuthContext,
    body: z.infer<typeof ExportRequestSchema>,
    ip?: string,
  ) {
    const allowed: Record<string, string[]> = {
      funnel: ['ADM', 'OPS', 'INS', 'AUD'],
      cohorts: ['INS', 'ADM', 'AUD'],
      marketplace: ['ADM', 'OPS', 'AUD'],
      impact: ['INS', 'ADM', 'AUD'],
    };
    if (!allowed[body.report].includes(a.activeRole ?? ''))
      throw new ForbiddenException(
        'Your active role cannot export this report',
      );
    const r = { from: body.from, to: body.to };
    let table: Record<string, unknown>[];
    if (body.report === 'funnel') table = (await this.funnel(a, r)).stages;
    else if (body.report === 'cohorts') table = (await this.cohorts(a)).items;
    else if (body.report === 'impact') table = (await this.impact(a)).items;
    else table = (await this.marketplace(r)).byCategory;
    const cols = table.length ? Object.keys(table[0]) : [];
    const cell = (v: unknown) => {
      const s =
        v === null || v === undefined
          ? ''
          : typeof v === 'object'
            ? JSON.stringify(v)
            : String(v as string | number);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [
      cols.join(','),
      ...table.map((row) => cols.map((c) => cell(row[c])).join(',')),
    ].join('\n');
    const [rec] = await this.db
      .insert(reportExports)
      .values({
        orgId: a.activeOrgId,
        requestedBy: a.userId,
        report: body.report,
        filters: r,
        format: 'csv',
        rowCount: table.length,
        fieldsMasked: [],
      })
      .returning();
    if (table.length >= BULK_EXPORT_ROWS)
      await this.db
        .insert(securityAlerts)
        .values({
          kind: 'bulk_export',
          details: {
            actorId: a.userId,
            report: body.report,
            rows: table.length,
          },
          status: 'open',
        });
    await this.audit.record({
      actorId: a.userId,
      actorRole: a.activeRole,
      orgId: a.activeOrgId,
      action: 'report.exported',
      subjectType: 'report_export',
      subjectId: rec.id,
      outcome: 'success',
      after: { report: body.report, rows: table.length },
      ip,
    });
    return {
      id: rec.id,
      report: body.report,
      format: 'csv',
      rows: table.length,
      filename: `uddoyktahub-${body.report}-${new Date().toISOString().slice(0, 10)}.csv`,
      content: csv,
    };
  }
}

@ApiTags('analytics')
@Controller()
@UseGuards(AuthGuard)
export class AnlController {
  constructor(private readonly svc: AnlService) {}

  @Get('dashboards')
  @ApiOperation({ summary: 'Dashboards my active role can open (FR-ANL-001)' })
  mine(@Req() req: AuthedRequest) {
    return this.svc.mine(req.auth);
  }

  @Get('dashboards/:id')
  @ApiOperation({
    summary:
      'Tiles for one dashboard D01-D20, from live records, RBAC-scoped (EP-132)',
  })
  dashboard(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.svc.dashboard(req.auth, id.toUpperCase());
  }

  @Get('analytics/funnel')
  @RequireRoles('ADM', 'OPS', 'INS', 'AUD')
  @ApiOperation({
    summary: 'Registration to first verified sale (EP-133, FR-ANL-002)',
  })
  funnel(@Req() req: AuthedRequest, @Query() q: Range) {
    return this.svc.funnel(req.auth, q);
  }

  @Get('analytics/cohorts')
  @RequireRoles('INS', 'ADM', 'AUD')
  @ApiOperation({ summary: 'Cohort outcomes (EP-134, FR-ANL-003)' })
  cohorts(@Req() req: AuthedRequest) {
    return this.svc.cohorts(req.auth);
  }

  @Get('analytics/marketplace')
  @RequireRoles('ADM', 'OPS', 'AUD', 'FIN')
  @ApiOperation({
    summary:
      'Supply, demand, fulfilment; GMV apart from revenue (EP-135, FR-ANL-004)',
  })
  marketplace(@Query() q: Range) {
    return this.svc.marketplace(q);
  }

  @Get('analytics/impact')
  @RequireRoles('INS', 'ADM', 'AUD')
  @ApiOperation({
    summary:
      'Aggregated impact by programme with small-number suppression (EP-137, FR-ANL-006)',
  })
  impact(@Req() req: AuthedRequest) {
    return this.svc.impact(req.auth);
  }

  @Post('analytics/exports')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Export an authorised report as CSV; logged (EP-136, FR-ANL-005)',
  })
  @ApiBody({ schema: openapi(ExportRequestSchema) })
  export(
    @Req() req: AuthedRequest,
    @Body(new ZodPipe(ExportRequestSchema))
    body: z.infer<typeof ExportRequestSchema>,
  ) {
    return this.svc.export(req.auth, body, req.ip);
  }
}

@Module({
  imports: [IamModule],
  controllers: [AnlController],
  providers: [AnlService],
})
export class AnlModule {}
