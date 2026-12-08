import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { AttemptRequestSchema, MarkingRequestSchema } from '@uddoyktahub/contracts';
import { and, asc, count, desc, eq, inArray } from 'drizzle-orm';
import { randomInt } from 'node:crypto';
import type { z } from 'zod';
import { DB, type Database } from '../db/database.module.js';
import {
  assessmentAttempts,
  assessments,
  certificates,
  cohortStaff,
  cohorts,
  courseVersions,
  courses,
  enrolments,
  files,
  lessonProgress,
  organizations,
  users,
} from '../db/schema/index.js';
import { AuditService } from '../iam/audit.service.js';
import type { AuthContext } from '../iam/auth.guard.js';
import { lessonIds, readStructure, type DueRule, type Question, type RubricItem } from './structure.js';

/**
 * Completion rule used until TBD-07 is decided (working assumption, labelled on every certificate):
 * every lesson of the enrolled version completed AND every assessment has a marked attempt at or above its pass mark.
 */
export const CERTIFICATE_RULE = 'working-assumption-v1: all lessons + all assessments passed';

/** Learner progress, assessments, marking, completion and certificates (FR-LMS-009..013). */
@Injectable()
export class LearningService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly audit: AuditService,
  ) {}

  /** EP-050: my courses with progress. */
  async myEnrolments(userId: string) {
    const rows = await this.db
      .select({
        id: enrolments.id,
        status: enrolments.status,
        cohortId: cohorts.id,
        cohortName: cohorts.name,
        startsOn: cohorts.startsOn,
        endsOn: cohorts.endsOn,
        versionId: courseVersions.id,
        version: courseVersions.version,
        courseId: courses.id,
        titleEn: courses.titleEn,
        titleBn: courses.titleBn,
        certificateCode: certificates.verificationCode,
      })
      .from(enrolments)
      .innerJoin(cohorts, eq(cohorts.id, enrolments.cohortId))
      .innerJoin(courseVersions, eq(courseVersions.id, cohorts.courseVersionId))
      .innerJoin(courses, eq(courses.id, courseVersions.courseId))
      .leftJoin(certificates, eq(certificates.enrolmentId, enrolments.id))
      .where(eq(enrolments.userId, userId))
      .orderBy(desc(enrolments.createdAt));
    const out = [];
    for (const r of rows) {
      const total = (await lessonIds(this.db, r.versionId)).length;
      const [{ done }] = await this.db.select({ done: count() }).from(lessonProgress).where(eq(lessonProgress.enrolmentId, r.id));
      const { versionId: _v, ...rest } = r;
      out.push({ ...rest, progressPct: total ? Math.round((done / total) * 100) : 0, lessonsDone: done, lessons: total });
    }
    return out;
  }

  /** My enrolment: the course content of the version I enrolled in, my progress and my attempts. */
  async myEnrolment(userId: string, enrolmentId: string) {
    const e = await this.ownEnrolment(userId, enrolmentId);
    if (e.status === 'invited') throw new ForbiddenException('Accept the invitation first');
    const structure = await readStructure(this.db, e.versionId, { content: true, answerKeys: false });
    const done = new Set((await this.db.select({ id: lessonProgress.lessonId }).from(lessonProgress).where(eq(lessonProgress.enrolmentId, enrolmentId))).map((r) => r.id));
    const attempts = await this.db.select().from(assessmentAttempts).where(eq(assessmentAttempts.enrolmentId, enrolmentId)).orderBy(asc(assessmentAttempts.createdAt));
    const [cert] = await this.db.select().from(certificates).where(eq(certificates.enrolmentId, enrolmentId));
    return {
      enrolment: { id: e.id, status: e.status, cohortId: e.cohortId },
      modules: structure.modules.map((m) => ({ ...m, lessons: m.lessons.map((l) => ({ ...l, completed: done.has(l.id) })) })),
      assessments: structure.assessments.map((a) => ({
        ...a,
        attempts: attempts
          .filter((t) => t.assessmentId === a.id)
          .map((t) => ({ id: t.id, status: t.status, score: t.score === null ? null : Number(t.score), feedback: t.feedback, submittedAt: t.submittedAt?.toISOString() ?? null })),
      })),
      certificate: cert ? certView(cert) : null,
    };
  }

  /** EP-051: the lesson must belong to the version the learner enrolled in. */
  async progress(auth: AuthContext, enrolmentId: string, lessonId: string) {
    const e = await this.ownEnrolment(auth.userId, enrolmentId);
    if (e.status !== 'enrolled' && e.status !== 'completed') throw new ForbiddenException('Only enrolled learners can record progress');
    const ids = await lessonIds(this.db, e.versionId);
    if (!ids.includes(lessonId)) throw new UnprocessableEntityException('That lesson is not part of the course version you are enrolled in');
    await this.db.insert(lessonProgress).values({ orgId: e.orgId, enrolmentId, lessonId, completedAt: new Date() }).onConflictDoNothing();
    const [{ done }] = await this.db.select({ done: count() }).from(lessonProgress).where(eq(lessonProgress.enrolmentId, enrolmentId));
    const completion = await this.recompute(enrolmentId, auth);
    return { lessonsDone: done, lessons: ids.length, progressPct: Math.round((done / ids.length) * 100), ...completion };
  }

  /** EP-052 (FR-LMS-010..012): every submission is kept as its own attempt row. */
  async attempt(auth: AuthContext, assessmentId: string, body: z.infer<typeof AttemptRequestSchema>, ip?: string) {
    const e = await this.ownEnrolment(auth.userId, body.enrolmentId);
    if (e.status !== 'enrolled') throw new ForbiddenException('Only enrolled learners can submit');
    const [a] = await this.db.select().from(assessments).where(eq(assessments.id, assessmentId));
    if (!a || a.courseVersionId !== e.versionId) throw new NotFoundException('Assessment not found in your course');
    const due = (a.dueRule ?? {}) as DueRule;
    if (due.dueAt && new Date() > new Date(due.dueAt)) throw new UnprocessableEntityException('The due date has passed');
    const [{ n }] = await this.db
      .select({ n: count() })
      .from(assessmentAttempts)
      .where(and(eq(assessmentAttempts.assessmentId, assessmentId), eq(assessmentAttempts.enrolmentId, e.id)));
    if (due.maxAttempts && n >= due.maxAttempts) throw new UnprocessableEntityException(`No attempts left (limit ${due.maxAttempts})`);

    if (body.fileIds?.length) {
      const owned = await this.db.select({ id: files.id }).from(files).where(and(inArray(files.id, body.fileIds), eq(files.ownerUserId, auth.userId)));
      if (owned.length !== new Set(body.fileIds).size) throw new UnprocessableEntityException('Attach only files you uploaded');
    }

    let score: number | null = null;
    let status: 'submitted' | 'marked' = 'submitted';
    let answers: unknown;
    if (a.kind === 'quiz') {
      const questions = (a.questions ?? []) as Question[];
      if (!body.answers) throw new UnprocessableEntityException('Answer the quiz questions');
      const unknown = Object.keys(body.answers).filter((k) => !questions.some((q) => q.key === k));
      if (unknown.length) throw new UnprocessableEntityException(`Unknown question keys: ${unknown.join(', ')}`);
      answers = body.answers;
      // Auto-score from the answer keys unless a short answer needs a trainer (FR-LMS-010).
      if (!questions.some((q) => q.type === 'short_answer')) {
        const right = questions.filter((q) => isCorrect(q, body.answers![q.key])).length;
        score = Math.round((right / questions.length) * 10000) / 100;
        status = 'marked';
      }
    } else {
      if (a.kind === 'capstone' && !body.evidenceRef) throw new UnprocessableEntityException('A capstone needs an evidence reference: your offer, portfolio or launch artifact (FR-LMS-012)');
      if (!body.text && !body.fileIds?.length && !body.evidenceRef) throw new UnprocessableEntityException('Add your work: text, files or an evidence reference');
      answers = { text: body.text ?? null, evidenceRef: body.evidenceRef ?? null };
    }
    const [row] = await this.db
      .insert(assessmentAttempts)
      .values({ orgId: e.orgId, assessmentId, enrolmentId: e.id, answers, fileIds: body.fileIds ?? null, score: score === null ? null : String(score), status, submittedAt: new Date() })
      .returning();
    await this.audit.record({ actorId: auth.userId, actorRole: auth.activeRole, orgId: e.orgId, action: 'assessment.submitted', subjectType: 'assessment_attempt', subjectId: row.id, outcome: 'success', after: { assessmentId, attempt: n + 1, status, score }, ip });
    const completion = status === 'marked' ? await this.recompute(e.id, auth) : { enrolmentStatus: e.status, certificate: null };
    return { id: row.id, attempt: n + 1, status, score, passMark: a.passMark === null ? null : Number(a.passMark), ...completion };
  }

  /** EP-053 (FR-LMS-011/012): an assigned trainer marks against the rubric; scores cannot exceed it. */
  async mark(auth: AuthContext, attemptId: string, body: z.infer<typeof MarkingRequestSchema>, ip?: string) {
    const [row] = await this.db
      .select({ attempt: assessmentAttempts, assessment: assessments, cohortId: enrolments.cohortId, learnerId: enrolments.userId })
      .from(assessmentAttempts)
      .innerJoin(assessments, eq(assessments.id, assessmentAttempts.assessmentId))
      .innerJoin(enrolments, eq(enrolments.id, assessmentAttempts.enrolmentId))
      .where(eq(assessmentAttempts.id, attemptId));
    if (!row) throw new NotFoundException('Submission not found');
    const [staff] = await this.db
      .select({ role: cohortStaff.role })
      .from(cohortStaff)
      .where(and(eq(cohortStaff.cohortId, row.cohortId!), eq(cohortStaff.userId, auth.userId), inArray(cohortStaff.role, ['trainer', 'mentor'])));
    if (!staff) throw new ForbiddenException('Only a trainer assigned to this cohort can mark');
    if (row.learnerId === auth.userId) throw new ForbiddenException('You cannot mark your own work');
    if (row.attempt.status !== 'submitted') throw new ConflictException(`This submission is already ${row.attempt.status}`);

    const rubric = (row.assessment.rubric ?? null) as RubricItem[] | null;
    let total: number;
    if (rubric?.length) {
      if (!body.rubricScores) throw new UnprocessableEntityException('Score every rubric criterion');
      const problems: string[] = [];
      for (const r of rubric) {
        const s = body.rubricScores.find((x) => x.criterion === r.criterion);
        if (!s) problems.push(`Missing score for "${r.criterion}"`);
        else if (s.score > r.maxScore) problems.push(`"${r.criterion}" is out of ${r.maxScore}`);
      }
      const extra = body.rubricScores.filter((s) => !rubric.some((r) => r.criterion === s.criterion));
      extra.forEach((s) => problems.push(`"${s.criterion}" is not in the rubric`));
      if (problems.length) throw new UnprocessableEntityException(problems);
      total = body.rubricScores.reduce((t, s) => t + s.score, 0);
    } else {
      if (body.score === undefined) throw new UnprocessableEntityException('Give a score (percent)');
      total = body.score;
    }
    const answers = { ...((row.attempt.answers ?? {}) as Record<string, unknown>), ...(body.rubricScores ? { rubricScores: body.rubricScores } : {}) };
    await this.db
      .update(assessmentAttempts)
      .set({ score: String(total), feedback: body.feedback, assessedBy: auth.userId, status: 'marked', answers, updatedAt: new Date() })
      .where(eq(assessmentAttempts.id, attemptId));
    await this.audit.record({ actorId: auth.userId, actorRole: auth.activeRole, orgId: row.attempt.orgId, action: 'assessment.marked', subjectType: 'assessment_attempt', subjectId: attemptId, outcome: 'success', after: { score: total, rubricScores: body.rubricScores ?? null }, ip });
    const completion = await this.recompute(row.attempt.enrolmentId!, auth);
    return { id: attemptId, status: 'marked' as const, score: total, passMark: row.assessment.passMark === null ? null : Number(row.assessment.passMark), ...completion };
  }

  /** EP-054: public check of a certificate code. */
  async verify(code: string) {
    const [row] = await this.db
      .select({ cert: certificates, holder: users.displayName, cohort: cohorts.name, issuer: organizations.legalName, version: courseVersions.version, titleEn: courses.titleEn, titleBn: courses.titleBn })
      .from(certificates)
      .innerJoin(enrolments, eq(enrolments.id, certificates.enrolmentId))
      .innerJoin(users, eq(users.id, enrolments.userId))
      .innerJoin(cohorts, eq(cohorts.id, enrolments.cohortId))
      .leftJoin(organizations, eq(organizations.id, cohorts.orgId))
      .innerJoin(courseVersions, eq(courseVersions.id, cohorts.courseVersionId))
      .innerJoin(courses, eq(courses.id, courseVersions.courseId))
      .where(eq(certificates.verificationCode, code.toUpperCase()));
    if (!row) throw new NotFoundException('No certificate with that code');
    return {
      valid: !row.cert.revokedAt,
      serial: row.cert.serial ?? '',
      holder: row.holder,
      courseTitleEn: row.titleEn ?? '',
      courseTitleBn: row.titleBn ?? '',
      courseVersion: row.version ?? 1,
      cohort: row.cohort ?? '',
      issuer: row.issuer,
      issuedAt: row.cert.issuedAt?.toISOString() ?? '',
      revokedAt: row.cert.revokedAt?.toISOString() ?? null,
    };
  }

  /** Completion and certificate issue (FR-LMS-009, FR-LMS-013). Runs after every progress or marking change. */
  private async recompute(enrolmentId: string, auth: AuthContext) {
    const [e] = await this.db
      .select({ id: enrolments.id, status: enrolments.status, orgId: enrolments.orgId, versionId: cohorts.courseVersionId, userId: enrolments.userId })
      .from(enrolments)
      .innerJoin(cohorts, eq(cohorts.id, enrolments.cohortId))
      .where(eq(enrolments.id, enrolmentId));
    const [existing] = await this.db.select().from(certificates).where(eq(certificates.enrolmentId, enrolmentId));
    if (existing) return { enrolmentStatus: e.status, certificate: certView(existing) };
    if (e.status !== 'enrolled') return { enrolmentStatus: e.status, certificate: null };

    const all = await lessonIds(this.db, e.versionId!);
    const [{ done }] = await this.db.select({ done: count() }).from(lessonProgress).where(eq(lessonProgress.enrolmentId, enrolmentId));
    if (done < all.length) return { enrolmentStatus: e.status, certificate: null };
    const list = await this.db.select().from(assessments).where(eq(assessments.courseVersionId, e.versionId!));
    const attempts = await this.db.select().from(assessmentAttempts).where(and(eq(assessmentAttempts.enrolmentId, enrolmentId), eq(assessmentAttempts.status, 'marked')));
    const passedAll = list.every((a) => attempts.some((t) => t.assessmentId === a.id && Number(t.score) >= Number(a.passMark ?? 0)));
    if (!passedAll) return { enrolmentStatus: e.status, certificate: null };

    const cert = await this.db.transaction(async (tx) => {
      await tx.update(enrolments).set({ status: 'completed', updatedAt: new Date() }).where(eq(enrolments.id, enrolmentId));
      const [c] = await tx
        .insert(certificates)
        .values({ orgId: e.orgId, enrolmentId, serial: serial(), verificationCode: code(), issuedAt: new Date(), ruleVersion: CERTIFICATE_RULE })
        .returning();
      return c;
    });
    await this.audit.record({ actorId: auth.userId, actorRole: auth.activeRole, orgId: e.orgId, action: 'certificate.issued', subjectType: 'certificate', subjectId: cert.id, outcome: 'success', after: { enrolmentId, learnerId: e.userId, serial: cert.serial, rule: CERTIFICATE_RULE } });
    return { enrolmentStatus: 'completed', certificate: certView(cert) };
  }

  private async ownEnrolment(userId: string, enrolmentId: string) {
    const [e] = await this.db
      .select({ id: enrolments.id, status: enrolments.status, orgId: enrolments.orgId, cohortId: enrolments.cohortId, userId: enrolments.userId, versionId: cohorts.courseVersionId })
      .from(enrolments)
      .innerJoin(cohorts, eq(cohorts.id, enrolments.cohortId))
      .where(eq(enrolments.id, enrolmentId));
    if (!e || e.userId !== userId) throw new NotFoundException('Enrolment not found');
    return { ...e, versionId: e.versionId! };
  }
}

function isCorrect(q: Question, given: unknown) {
  if (q.type === 'single') return given === q.answer;
  if (q.type === 'true_false') return given === q.answer;
  if (q.type === 'multi') {
    if (!Array.isArray(given) || !Array.isArray(q.answer)) return false;
    const a = [...new Set(given as number[])].sort();
    const b = [...q.answer].sort();
    return a.length === b.length && a.every((x, i) => x === b[i]);
  }
  return false;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
const pick = (n: number) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
const serial = () => `UH-${new Date().getFullYear()}-${pick(8)}`;
const code = () => pick(12);

function certView(c: typeof certificates.$inferSelect) {
  return { serial: c.serial, verificationCode: c.verificationCode, issuedAt: c.issuedAt?.toISOString() ?? null, revokedAt: c.revokedAt?.toISOString() ?? null, rule: c.ruleVersion };
}
