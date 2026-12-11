import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { AttendanceRequestSchema, CohortStaffRequestSchema, CreateCohortRequestSchema, EnrolRequestSchema, OpenBatchesQuerySchema } from '@uddoyktahub/contracts';
import { and, asc, count, desc, eq, gt, inArray, isNull, or, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { DB, type Database } from '../db/database.module.js';
import {
  assessmentAttempts,
  assessments,
  attendanceRecords,
  certificates,
  cohortStaff,
  cohorts,
  courseVersions,
  courses,
  enrolments,
  lessonProgress,
  programmes,
  users,
} from '../db/schema/index.js';
import { AccessService } from '../iam/access.service.js';
import { AuditService } from '../iam/audit.service.js';
import type { AuthContext } from '../iam/auth.guard.js';
import { maskPhone, normalizeBdMobile } from '../iam/phone.js';
import { PaymentsService } from '../market/payments.js';
import { lessonIds } from './structure.js';

type Cohort = typeof cohorts.$inferSelect;
/** Seats are taken by invited, enrolled and completed learners. */
const SEAT_STATUSES = ['invited', 'enrolled', 'completed'];
const ENROLLABLE = ['open', 'running'];

/** Cohorts, staff, enrolment and attendance (FR-LMS-004..008, 014). */
@Injectable()
export class CohortsService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly access: AccessService,
    private readonly audit: AuditService,
    private readonly payments: PaymentsService,
  ) {}

  /** EP-043: against an approved programme of the institution, on a published course version. */
  async create(auth: AuthContext, body: z.infer<typeof CreateCohortRequestSchema>, ip?: string) {
    const orgId = auth.activeOrgId;
    if (!orgId) throw new ForbiddenException('Switch to your institution first');
    const [programme] = await this.db.select().from(programmes).where(and(eq(programmes.id, body.programmeId), eq(programmes.orgId, orgId)));
    if (!programme) throw new NotFoundException('Programme not found in your organization');
    if (programme.status !== 'approved' && programme.status !== 'active') throw new UnprocessableEntityException('The programme must be approved before cohorts are created');
    const [version] = await this.db
      .select()
      .from(courseVersions)
      .where(
        and(
          eq(courseVersions.courseId, body.courseId),
          eq(courseVersions.status, 'published'),
          body.courseVersion ? eq(courseVersions.version, body.courseVersion) : undefined,
        ),
      )
      .orderBy(desc(courseVersions.version))
      .limit(1);
    if (!version) throw new UnprocessableEntityException('No published version of that course');
    const [row] = await this.db
      .insert(cohorts)
      .values({
        orgId,
        programmeId: programme.id,
        courseVersionId: version.id,
        name: body.name,
        seats: body.seats,
        startsOn: body.startsOn,
        endsOn: body.endsOn,
        enrolOpensAt: new Date(body.enrolOpensAt),
        enrolClosesAt: new Date(body.enrolClosesAt),
        eligibility: body.eligibility,
        deliveryMode: body.deliveryMode,
        venue: body.deliveryMode === 'online' ? null : body.venue,
        district: body.deliveryMode === 'online' ? null : body.district,
        feeBdt: body.feeBdt ? body.feeBdt.toFixed(2) : null,
        status: 'open',
      })
      .returning();
    await this.log(auth, 'cohort.created', row.id, orgId, { ...body, courseVersion: version.version }, ip);
    return this.view(row);
  }

  /**
   * Public list of batches anyone can book now (FR-LMS-006/007): self-enrolment on, cohort open or running and the
   * enrolment window not closed. Seats left count invited, enrolled and completed learners.
   */
  async openBatches(q: z.infer<typeof OpenBatchesQuerySchema>) {
    const now = new Date();
    const rows = await this.db
      .select({ c: cohorts, courseId: courses.id, titleEn: courses.titleEn, titleBn: courses.titleBn })
      .from(cohorts)
      .innerJoin(courseVersions, eq(courseVersions.id, cohorts.courseVersionId))
      .innerJoin(courses, eq(courses.id, courseVersions.courseId))
      .where(
        and(
          inArray(cohorts.status, ENROLLABLE),
          sql`(${cohorts.eligibility} ->> 'selfEnrol')::boolean is true`,
          or(isNull(cohorts.enrolClosesAt), gt(cohorts.enrolClosesAt, now)),
          q.courseId ? eq(courses.id, q.courseId) : undefined,
          q.deliveryMode ? eq(cohorts.deliveryMode, q.deliveryMode) : undefined,
        ),
      )
      .orderBy(asc(cohorts.startsOn));
    const ids = rows.map((r) => r.c.id);
    const taken = ids.length
      ? await this.db
          .select({ cohortId: enrolments.cohortId, n: count() })
          .from(enrolments)
          .where(and(inArray(enrolments.cohortId, ids), inArray(enrolments.status, SEAT_STATUSES)))
          .groupBy(enrolments.cohortId)
      : [];
    return {
      items: rows.map(({ c, courseId, titleEn, titleBn }) => {
        const n = taken.find((t) => t.cohortId === c.id)?.n ?? 0;
        return {
          id: c.id,
          name: c.name,
          course: { id: courseId, titleEn, titleBn },
          deliveryMode: c.deliveryMode,
          venue: c.venue,
          district: c.district,
          startsOn: c.startsOn,
          endsOn: c.endsOn,
          seats: c.seats,
          seatsLeft: Math.max(0, (c.seats ?? 0) - n),
          feeBdt: c.feeBdt === null ? null : Number(c.feeBdt),
        };
      }),
    };
  }

  /** EP-044 (FR-LMS-014): totals are computed from the cohort's own records, so they reconcile. */
  async detail(auth: AuthContext, id: string) {
    const cohort = await this.cohort(id);
    await this.assertCanView(auth, cohort);
    const versionId = cohort.courseVersionId!;
    const [version] = await this.db
      .select({ version: courseVersions.version, courseId: courses.id, titleEn: courses.titleEn, titleBn: courses.titleBn, format: courses.format })
      .from(courseVersions)
      .innerJoin(courses, eq(courses.id, courseVersions.courseId))
      .where(eq(courseVersions.id, versionId));
    const learners = await this.db
      .select({ id: enrolments.id, userId: users.id, name: users.displayName, phone: users.phoneNumber, status: enrolments.status, source: enrolments.source })
      .from(enrolments)
      .innerJoin(users, eq(users.id, enrolments.userId))
      .where(eq(enrolments.cohortId, id))
      .orderBy(asc(users.displayName));
    const ids = learners.map((l) => l.id);
    const totalLessons = (await lessonIds(this.db, versionId)).length;
    const progress = ids.length
      ? await this.db.select({ id: lessonProgress.enrolmentId, n: count() }).from(lessonProgress).where(inArray(lessonProgress.enrolmentId, ids)).groupBy(lessonProgress.enrolmentId)
      : [];
    const attendance = ids.length
      ? await this.db
          .select({ id: attendanceRecords.enrolmentId, status: attendanceRecords.status, n: count() })
          .from(attendanceRecords)
          .where(eq(attendanceRecords.cohortId, id))
          .groupBy(attendanceRecords.enrolmentId, attendanceRecords.status)
      : [];
    const assessmentRows = await this.db.select().from(assessments).where(eq(assessments.courseVersionId, versionId));
    const attempts = ids.length
      ? await this.db
          .select({ assessmentId: assessmentAttempts.assessmentId, enrolmentId: assessmentAttempts.enrolmentId, status: assessmentAttempts.status, score: assessmentAttempts.score })
          .from(assessmentAttempts)
          .where(inArray(assessmentAttempts.enrolmentId, ids))
      : [];
    const [{ certs }] = await this.db.select({ certs: count() }).from(certificates).where(inArray(certificates.enrolmentId, ids.length ? ids : ['00000000-0000-0000-0000-000000000000']));
    const staff = await this.db
      .select({ userId: cohortStaff.userId, role: cohortStaff.role, name: users.displayName })
      .from(cohortStaff)
      .innerJoin(users, eq(users.id, cohortStaff.userId))
      .where(eq(cohortStaff.cohortId, id));

    const byStatus = (s: string) => learners.filter((l) => l.status === s).length;
    const present = attendance.filter((a) => a.status === 'present').reduce((t, a) => t + a.n, 0);
    const marked = attendance.reduce((t, a) => t + a.n, 0);
    const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
    return {
      cohort: this.view(cohort),
      course: version,
      staff,
      totals: {
        seats: cohort.seats ?? 0,
        seatsTaken: learners.filter((l) => SEAT_STATUSES.includes(l.status ?? '')).length,
        invited: byStatus('invited'),
        enrolled: byStatus('enrolled'),
        completed: byStatus('completed'),
        withdrawn: byStatus('withdrawn'),
        certificatesIssued: certs,
        attendanceRatePct: pct(present, marked),
        lessons: totalLessons,
      },
      assessments: assessmentRows.map((a) => {
        const mine = attempts.filter((t) => t.assessmentId === a.id);
        const pass = a.passMark === null ? 0 : Number(a.passMark);
        return {
          id: a.id,
          kind: a.kind,
          title: a.title,
          submitted: new Set(mine.map((t) => t.enrolmentId)).size,
          awaitingMarking: mine.filter((t) => t.status === 'submitted').length,
          passed: new Set(mine.filter((t) => t.status === 'marked' && Number(t.score) >= pass).map((t) => t.enrolmentId)).size,
        };
      }),
      learners: learners.map((l) => {
        const done = progress.find((p) => p.id === l.id)?.n ?? 0;
        const att = attendance.filter((a) => a.id === l.id);
        return {
          enrolmentId: l.id,
          userId: l.userId,
          name: l.name,
          phone: l.phone ? maskPhone(l.phone) : null,
          status: l.status,
          source: l.source,
          progressPct: pct(done, totalLessons),
          attendance: { present: att.filter((a) => a.status === 'present').reduce((t, a) => t + a.n, 0), recorded: att.reduce((t, a) => t + a.n, 0) },
        };
      }),
    };
  }

  /** EP-045 (FR-LMS-005): replaces the cohort's staff list. Trainers and mentors must hold the TRN role. */
  async setStaff(auth: AuthContext, id: string, body: z.infer<typeof CohortStaffRequestSchema>, ip?: string) {
    const cohort = await this.cohort(id);
    this.assertManager(auth, cohort);
    const problems: string[] = [];
    for (const [i, s] of body.staff.entries()) {
      const held = await this.access.assignments(s.userId);
      const ok =
        s.role === 'coordinator'
          ? held.some((h) => h.role === 'TRN' || (h.role === 'INS' && h.orgId === cohort.orgId))
          : held.some((h) => h.role === 'TRN');
      if (!ok) problems.push(`staff.${i}: user does not hold the ${s.role === 'coordinator' ? 'trainer or institution admin' : 'trainer'} role`);
    }
    if (problems.length) throw new UnprocessableEntityException(problems);
    const before = await this.db.select({ userId: cohortStaff.userId, role: cohortStaff.role }).from(cohortStaff).where(eq(cohortStaff.cohortId, id));
    const unique = [...new Map(body.staff.map((s) => [`${s.userId}:${s.role}`, s])).values()];
    await this.db.transaction(async (tx) => {
      await tx.delete(cohortStaff).where(eq(cohortStaff.cohortId, id));
      if (unique.length) await tx.insert(cohortStaff).values(unique.map((s) => ({ orgId: cohort.orgId, cohortId: id, userId: s.userId, role: s.role })));
    });
    await this.log(auth, 'cohort.staff_set', id, cohort.orgId, { before, after: unique }, ip);
    return unique;
  }

  /**
   * EP-046 (FR-LMS-006/007): institution nominates or invites; a learner self-enrols or accepts an invitation.
   * Capacity, enrolment window and eligibility are enforced; only an institution admin may override, with a reason.
   */
  async enrol(auth: AuthContext, id: string, body: z.infer<typeof EnrolRequestSchema>, ip?: string) {
    const isSelf = body.source === 'self';
    if (isSelf && auth.activeRole !== 'ENT') throw new ForbiddenException('Switch to your learner (entrepreneur) role to enrol yourself');
    if (!isSelf && auth.activeRole !== 'INS') throw new ForbiddenException('Only an institution admin can nominate or invite');
    if (isSelf && body.overrideReason) throw new ForbiddenException('Only an institution admin can override enrolment rules');

    const cohortRow = await this.cohort(id);
    if (!isSelf) this.assertManager(auth, cohortRow);
    const learnerId = isSelf ? auth.userId : await this.findLearner(body);
    if (!isSelf) {
      const held = await this.access.assignments(learnerId);
      if (!held.some((h) => h.role === 'ENT')) throw new UnprocessableEntityException('That person does not have a learner (entrepreneur) account');
    }

    const outcome = await this.db.transaction(async (tx) => {
      // Lock the cohort row so two enrolments cannot both take the last seat.
      const [cohort] = await tx.select().from(cohorts).where(eq(cohorts.id, id)).for('update');
      if (!ENROLLABLE.includes(cohort.status ?? '')) throw new UnprocessableEntityException(`Enrolment is closed: the cohort is ${cohort.status}`);
      const [existing] = await tx.select().from(enrolments).where(and(eq(enrolments.cohortId, id), eq(enrolments.userId, learnerId)));
      const now = new Date();
      const inWindow = (!cohort.enrolOpensAt || now >= cohort.enrolOpensAt) && (!cohort.enrolClosesAt || now <= cohort.enrolClosesAt);

      const fee = Number(cohort.feeBdt ?? 0);
      if (existing) {
        if (isSelf && existing.status === 'pending_payment') {
          if (cohort.enrolClosesAt && now > cohort.enrolClosesAt) throw new UnprocessableEntityException('The enrolment window has closed');
          return { row: existing, action: 'enrolment.payment_retried', overrides: [] as string[], fee };
        }
        if (isSelf && existing.status === 'invited') {
          if (cohort.enrolClosesAt && now > cohort.enrolClosesAt) throw new UnprocessableEntityException('The enrolment window has closed; ask the institution');
          const [row] = await tx.update(enrolments).set({ status: 'enrolled', updatedAt: now }).where(eq(enrolments.id, existing.id)).returning();
          return { row, action: 'enrolment.invitation_accepted', overrides: [] as string[], fee: 0 };
        }
        throw new ConflictException('Already in this cohort');
      }

      const [{ taken }] = await tx
        .select({ taken: count() })
        .from(enrolments)
        .where(and(eq(enrolments.cohortId, id), inArray(enrolments.status, SEAT_STATUSES)));
      const blocks: string[] = [];
      if (taken >= (cohort.seats ?? 0)) blocks.push('capacity');
      if (!inWindow) blocks.push('enrolment_window');
      if (isSelf && !(cohort.eligibility as { selfEnrol?: boolean } | null)?.selfEnrol) {
        throw new UnprocessableEntityException('This cohort does not take self-enrolment; ask the institution to nominate you');
      }
      if (blocks.length && !body.overrideReason) {
        throw new UnprocessableEntityException(
          `Blocked by ${blocks.join(' and ')}. ${isSelf ? 'Ask the institution to enrol you.' : 'An institution admin can override with a reason.'}`,
        );
      }
      // A paid open batch (FR-LMS-006): the seat is confirmed only by a verified gateway callback (BR-008).
      const paid = isSelf && fee > 0;
      const [row] = await tx
        .insert(enrolments)
        .values({ orgId: cohort.orgId, cohortId: id, userId: learnerId, source: body.source, status: paid ? 'pending_payment' : body.source === 'invitation' ? 'invited' : 'enrolled' })
        .returning();
      return { row, action: paid ? 'enrolment.payment_pending' : `enrolment.${body.source}`, overrides: blocks, fee: paid ? fee : 0 };
    });
    const payment = outcome.row.status === 'pending_payment' ? await this.payments.cohortIntent(outcome.row, cohortRow, outcome.fee) : undefined;
    await this.log(auth, outcome.action, id, cohortRow.orgId, { enrolmentId: outcome.row.id, learnerId, status: outcome.row.status, overrides: outcome.overrides, overrideReason: body.overrideReason ?? null }, ip);
    return { id: outcome.row.id, cohortId: id, userId: learnerId, source: outcome.row.source, status: outcome.row.status, overridden: outcome.overrides, payment };
  }

  /** EP-049 (FR-LMS-008): assigned staff or the institution; changes keep the old value, actor, time and reason. */
  async attendance(auth: AuthContext, id: string, body: z.infer<typeof AttendanceRequestSchema>, ip?: string) {
    const cohort = await this.cohort(id);
    const isInstitution = auth.activeRole === 'INS' && auth.activeOrgId === cohort.orgId;
    if (!isInstitution && !(auth.activeRole === 'TRN' && (await this.isStaff(id, auth.userId)))) {
      throw new ForbiddenException('Only staff assigned to this cohort can take attendance');
    }
    const ids = body.records.map((r) => r.enrolmentId);
    const learners = await this.db
      .select({ id: enrolments.id, status: enrolments.status })
      .from(enrolments)
      .where(and(eq(enrolments.cohortId, id), inArray(enrolments.id, ids)));
    const ok = new Set(learners.filter((l) => l.status === 'enrolled' || l.status === 'completed').map((l) => l.id));
    const bad = ids.filter((e) => !ok.has(e));
    if (bad.length) throw new UnprocessableEntityException(bad.map((e) => `${e}: not an enrolled learner of this cohort`));

    const existing = await this.db
      .select()
      .from(attendanceRecords)
      .where(and(eq(attendanceRecords.cohortId, id), eq(attendanceRecords.sessionDate, body.sessionDate), inArray(attendanceRecords.enrolmentId, ids)));
    const changes = body.records
      .map((r) => ({ ...r, before: existing.find((e) => e.enrolmentId === r.enrolmentId)?.status ?? null }))
      .filter((r) => r.before !== r.status);
    if (changes.some((c) => c.before !== null) && !body.reason) throw new UnprocessableEntityException('Give a reason when changing attendance that was already recorded');

    for (const c of changes) {
      await this.db
        .insert(attendanceRecords)
        .values({ orgId: cohort.orgId, cohortId: id, enrolmentId: c.enrolmentId, sessionDate: body.sessionDate, status: c.status, recordedBy: auth.userId })
        .onConflictDoUpdate({
          target: [attendanceRecords.enrolmentId, attendanceRecords.sessionDate],
          set: { status: c.status, recordedBy: auth.userId, updatedAt: new Date() },
        });
    }
    if (changes.length) {
      await this.log(auth, 'cohort.attendance_recorded', id, cohort.orgId, { sessionDate: body.sessionDate, reason: body.reason ?? null, changes: changes.map((c) => ({ enrolmentId: c.enrolmentId, from: c.before, to: c.status })) }, ip);
    }
    return { sessionDate: body.sessionDate, changed: changes.length, unchanged: body.records.length - changes.length };
  }

  // ---- helpers ----

  async cohort(id: string) {
    const [row] = await this.db.select().from(cohorts).where(eq(cohorts.id, id));
    if (!row) throw new NotFoundException('Cohort not found');
    return row;
  }

  async isStaff(cohortId: string, userId: string) {
    const [row] = await this.db.select({ id: cohortStaff.id }).from(cohortStaff).where(and(eq(cohortStaff.cohortId, cohortId), eq(cohortStaff.userId, userId)));
    return !!row;
  }

  private async assertCanView(auth: AuthContext, cohort: Cohort) {
    if (auth.activeRole === 'ADM' || auth.activeRole === 'AUD') return;
    if (auth.activeRole === 'INS' && auth.activeOrgId === cohort.orgId) return;
    if (auth.activeRole === 'TRN' && (await this.isStaff(cohort.id, auth.userId))) return;
    throw new ForbiddenException('Only this cohort’s institution, its assigned staff, admin or auditor can see it');
  }

  private assertManager(auth: AuthContext, cohort: Cohort) {
    if (auth.activeRole === 'ADM') return;
    if (auth.activeRole === 'INS' && auth.activeOrgId === cohort.orgId) return;
    throw new ForbiddenException('Only this cohort’s institution admin can do this');
  }

  private async findLearner(body: z.infer<typeof EnrolRequestSchema>) {
    if (body.userId) {
      const [u] = await this.db.select({ id: users.id }).from(users).where(eq(users.id, body.userId));
      if (!u) throw new NotFoundException('No such user');
      return u.id;
    }
    if (body.phoneNumber) {
      const phone = normalizeBdMobile(body.phoneNumber);
      if (!phone) throw new UnprocessableEntityException('Not a Bangladesh mobile number');
      const [u] = await this.db.select({ id: users.id }).from(users).where(eq(users.phoneNumber, phone));
      if (!u) throw new NotFoundException('No account with that number yet; the learner must sign up first');
      return u.id;
    }
    throw new UnprocessableEntityException('Give the learner’s userId or phoneNumber');
  }

  view(c: Cohort) {
    return {
      id: c.id,
      orgId: c.orgId,
      programmeId: c.programmeId,
      courseVersionId: c.courseVersionId,
      name: c.name,
      seats: c.seats,
      startsOn: c.startsOn,
      endsOn: c.endsOn,
      enrolOpensAt: c.enrolOpensAt?.toISOString() ?? null,
      enrolClosesAt: c.enrolClosesAt?.toISOString() ?? null,
      eligibility: c.eligibility,
      deliveryMode: c.deliveryMode,
      venue: c.venue,
      district: c.district,
      feeBdt: c.feeBdt === null ? null : Number(c.feeBdt),
      status: c.status,
    };
  }

  private log(auth: AuthContext, action: string, cohortId: string, orgId: string, after: unknown, ip?: string) {
    return this.audit.record({ actorId: auth.userId, actorRole: auth.activeRole, orgId, action, subjectType: 'cohort', subjectId: cohortId, outcome: 'success', after, ip });
  }
}
