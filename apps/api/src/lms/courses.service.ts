import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateCourseRequestSchema, CourseQuerySchema, StructureRequest, TransitionRequestSchema } from '@uddoyktahub/contracts';
import { and, asc, count, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { DB, type Database } from '../db/database.module.js';
import { courseVersions, courses } from '../db/schema/index.js';
import { AuditService } from '../iam/audit.service.js';
import type { AuthContext } from '../iam/auth.guard.js';
import { copyStructure, lessonIds, readStructure, validateStructure, writeStructure } from './structure.js';

type Course = typeof courses.$inferSelect;
type Version = typeof courseVersions.$inferSelect;

/** Courses, versions and their review/publication lifecycle (FR-LMS-001..003, 016). */
@Injectable()
export class CoursesService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly audit: AuditService,
  ) {}

  /** EP-037: published courses only. */
  async list(q: z.infer<typeof CourseQuerySchema>) {
    const where = and(
      eq(courses.status, 'published'),
      q.language ? eq(courses.language, q.language) : undefined,
      q.level ? eq(courses.level, q.level) : undefined,
      q.format ? eq(courses.format, q.format) : undefined,
      q.q ? or(ilike(courses.titleEn, like(q.q)), ilike(courses.titleBn, like(q.q))) : undefined,
    );
    const [{ total }] = await this.db.select({ total: count() }).from(courses).where(where);
    const rows = await this.db
      .select()
      .from(courses)
      .where(where)
      .orderBy(desc(courses.createdAt))
      .limit(q.pageSize)
      .offset((q.page - 1) * q.pageSize);
    const published = await this.latestPublished(rows.map((r) => r.id));
    return { items: rows.map((c) => summary(c, published.get(c.id)?.version ?? null)), page: q.page, pageSize: q.pageSize, total };
  }

  /** Public course page: outline of the latest published version, no lesson content or answer keys. */
  async publicDetail(id: string) {
    const course = await this.course(id);
    const version = (await this.latestPublished([id])).get(id);
    if (course.status !== 'published' || !version) throw new NotFoundException('Course not found');
    return { ...summary(course, version.version), objectives: course.objectives ?? [], prerequisites: course.prerequisites, outline: await readStructure(this.db, version.id, { content: false, answerKeys: false }) };
  }

  /** EP-038. A trainer creates for their active organization; an admin for any (or the platform). */
  async create(auth: AuthContext, body: z.infer<typeof CreateCourseRequestSchema>, ip: string | undefined) {
    let ownerOrgId: string | null;
    if (auth.activeRole === 'TRN') {
      if (!auth.activeOrgId) throw new ForbiddenException('Switch to the trainer role of an organization first');
      if (body.ownerOrgId && body.ownerOrgId !== auth.activeOrgId) throw new ForbiddenException('Trainers create courses for their own organization');
      ownerOrgId = auth.activeOrgId;
    } else {
      ownerOrgId = body.ownerOrgId ?? null;
    }
    const result = await this.db.transaction(async (tx) => {
      const [course] = await tx
        .insert(courses)
        .values({
          titleBn: body.titleBn,
          titleEn: body.titleEn,
          description: body.description,
          language: body.language,
          level: body.level,
          objectives: body.objectives,
          prerequisites: body.prerequisites ?? null,
          format: body.format,
          ownerOrgId,
          status: 'draft',
        })
        .returning();
      const [version] = await tx.insert(courseVersions).values({ courseId: course.id, version: 1, status: 'draft' }).returning();
      return { course, version };
    });
    await this.log(auth, 'course.created', result.course.id, ownerOrgId, { titleEn: body.titleEn, version: 1 }, ip);
    return { ...summary(result.course, null), version: 1, versionStatus: 'draft' as const };
  }

  /** Staff view of one version, with lesson content and answer keys. */
  async version(auth: AuthContext, id: string, v: number) {
    const course = await this.course(id);
    if (auth.activeRole !== 'AUD') this.assertAuthor(auth, course);
    const version = await this.versionRow(id, v);
    const versions = await this.db.select({ version: courseVersions.version, status: courseVersions.status }).from(courseVersions).where(eq(courseVersions.courseId, id)).orderBy(asc(courseVersions.version));
    return {
      course: { ...summary(course, null), objectives: course.objectives ?? [], prerequisites: course.prerequisites },
      version: versionView(version),
      versions,
      structure: await readStructure(this.db, version.id, { content: true, answerKeys: true }),
    };
  }

  /** EP-039: drafts only. Learner records never point at a draft, so replacing it is safe. */
  async saveStructure(auth: AuthContext, id: string, v: number, body: StructureRequest, ip: string | undefined) {
    const course = await this.course(id);
    this.assertAuthor(auth, course);
    const version = await this.versionRow(id, v);
    if (version.status !== 'draft') throw new ConflictException(`Version ${v} is ${version.status}; only a draft can be changed. Use "revise" to start a new version.`);
    await validateStructure(this.db, body);
    await this.db.transaction((tx) => writeStructure(tx, version.id, body));
    await this.log(auth, 'course.structure_saved', id, course.ownerOrgId, { version: v, modules: body.modules.length, lessons: body.modules.reduce((t, m) => t + m.lessons.length, 0), assessments: body.assessments.length }, ip);
    return readStructure(this.db, version.id, { content: true, answerKeys: true });
  }

  /**
   * EP-040 (FR-LMS-016): submit -> in_review -> publish (admin reviewer, not the submitter) | reject -> draft;
   * retire a published version; revise = copy a version into a new draft. Old versions keep their learners.
   */
  async transition(auth: AuthContext, id: string, v: number, body: z.infer<typeof TransitionRequestSchema>, ip: string | undefined) {
    const course = await this.course(id);
    const version = await this.versionRow(id, v);
    const isAdm = auth.activeRole === 'ADM';
    const move = (from: string[], to: string) => {
      if (!from.includes(version.status)) throw new ConflictException(`Cannot ${body.action} a version that is ${version.status}`);
      return to;
    };
    let result: Version;
    switch (body.action) {
      case 'submit': {
        this.assertAuthor(auth, course);
        move(['draft'], 'in_review');
        if (!(await lessonIds(this.db, version.id)).length) throw new BadRequestException('Add at least one lesson before submitting');
        result = await this.updateVersion(version.id, { status: 'in_review', submittedBy: auth.userId });
        break;
      }
      case 'publish':
      case 'reject': {
        if (!isAdm) throw new ForbiddenException('Only a platform admin reviews course versions');
        move(['in_review'], body.action === 'publish' ? 'published' : 'draft');
        if (version.submittedBy === auth.userId) throw new ForbiddenException('The reviewer must not be the person who submitted this version');
        result = await this.updateVersion(
          version.id,
          body.action === 'publish' ? { status: 'published', reviewerId: auth.userId, publishedAt: new Date() } : { status: 'draft', reviewerId: auth.userId },
        );
        break;
      }
      case 'retire': {
        if (!isAdm) throw new ForbiddenException('Only a platform admin retires a course version');
        move(['published'], 'retired');
        result = await this.updateVersion(version.id, { status: 'retired', retiredAt: new Date() });
        break;
      }
      case 'revise': {
        this.assertAuthor(auth, course);
        move(['published', 'retired'], 'draft');
        const open = await this.db
          .select({ version: courseVersions.version })
          .from(courseVersions)
          .where(and(eq(courseVersions.courseId, id), inArray(courseVersions.status, ['draft', 'in_review'])));
        if (open.length) throw new ConflictException('Finish or withdraw the open draft first');
        const [{ max }] = await this.db.select({ max: sql<number>`max(${courseVersions.version})` }).from(courseVersions).where(eq(courseVersions.courseId, id));
        result = await this.db.transaction(async (tx) => {
          const [next] = await tx.insert(courseVersions).values({ courseId: id, version: Number(max) + 1, status: 'draft' }).returning();
          await copyStructure(tx, version.id, next.id);
          return next;
        });
        break;
      }
    }
    await this.syncCourseStatus(id);
    await this.log(auth, `course.version_${body.action}`, id, course.ownerOrgId, { version: v, resultVersion: result.version, status: result.status, note: body.note ?? null }, ip);
    return versionView(result);
  }

  // ---- helpers ----

  async course(id: string) {
    const [course] = await this.db.select().from(courses).where(eq(courses.id, id));
    if (!course) throw new NotFoundException('Course not found');
    return course;
  }

  private async versionRow(courseId: string, v: number) {
    const [version] = await this.db.select().from(courseVersions).where(and(eq(courseVersions.courseId, courseId), eq(courseVersions.version, v)));
    if (!version) throw new NotFoundException(`Version ${v} not found`);
    return version;
  }

  /** Content managers: platform admin, or a trainer of the organization that owns the course (working assumption for "TRN assigned"). */
  private assertAuthor(auth: AuthContext, course: Course) {
    if (auth.activeRole === 'ADM') return;
    if (auth.activeRole === 'TRN' && course.ownerOrgId && course.ownerOrgId === auth.activeOrgId) return;
    throw new ForbiddenException('Only the owning organization’s trainers or a platform admin can change this course');
  }

  private async updateVersion(id: string, set: Partial<Version>) {
    const [row] = await this.db.update(courseVersions).set({ ...set, updatedAt: new Date() }).where(eq(courseVersions.id, id)).returning();
    return row;
  }

  /** courses.status mirrors the most advanced version: published > in_review > draft > retired. */
  private async syncCourseStatus(courseId: string) {
    const rows = await this.db.select({ status: courseVersions.status }).from(courseVersions).where(eq(courseVersions.courseId, courseId));
    const has = (s: string) => rows.some((r) => r.status === s);
    const status = has('published') ? 'published' : has('in_review') ? 'in_review' : has('draft') ? 'draft' : 'retired';
    await this.db.update(courses).set({ status, updatedAt: new Date() }).where(eq(courses.id, courseId));
  }

  async latestPublished(courseIds: string[]) {
    if (!courseIds.length) return new Map<string, Version>();
    const rows = await this.db
      .select()
      .from(courseVersions)
      .where(and(inArray(courseVersions.courseId, courseIds), eq(courseVersions.status, 'published')))
      .orderBy(desc(courseVersions.version));
    const map = new Map<string, Version>();
    for (const r of rows) if (r.courseId && !map.has(r.courseId)) map.set(r.courseId, r);
    return map;
  }

  private log(auth: AuthContext, action: string, courseId: string, orgId: string | null, after: unknown, ip: string | undefined) {
    return this.audit.record({ actorId: auth.userId, actorRole: auth.activeRole, orgId, action, subjectType: 'course', subjectId: courseId, outcome: 'success', after, ip });
  }
}

function summary(c: Course, publishedVersion: number | null) {
  return {
    id: c.id,
    titleBn: c.titleBn ?? '',
    titleEn: c.titleEn ?? '',
    description: c.description,
    language: c.language ?? '',
    level: c.level ?? '',
    format: c.format ?? '',
    ownerOrgId: c.ownerOrgId,
    status: (c.status ?? 'draft') as 'draft' | 'in_review' | 'published' | 'retired',
    publishedVersion,
  };
}

function versionView(v: Version) {
  return {
    id: v.id,
    version: v.version,
    status: v.status,
    submittedBy: v.submittedBy,
    reviewerId: v.reviewerId,
    publishedAt: v.publishedAt?.toISOString() ?? null,
    retiredAt: v.retiredAt?.toISOString() ?? null,
  };
}

const like = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
