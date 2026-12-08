import { BadRequestException } from '@nestjs/common';
import type { StructureRequest } from '@uddoyktahub/contracts';
import { asc, eq, inArray } from 'drizzle-orm';
import type { Database } from '../db/database.module.js';
import { assessments, courseModules, files, lessons } from '../db/schema/index.js';

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];
type Db = Database | Tx;

export interface LessonContent {
  title: string;
  body?: string;
  url?: string;
}
export interface Question {
  key: string;
  type: 'single' | 'multi' | 'true_false' | 'short_answer';
  prompt: string;
  options?: string[];
  answer?: number | number[] | boolean;
}
export interface RubricItem {
  criterion: string;
  maxScore: number;
}
export interface DueRule {
  dueAt?: string;
  maxAttempts?: number;
}

/** Checks the structure rules that a schema alone cannot express (FR-LMS-010..012). */
export async function validateStructure(db: Db, s: StructureRequest) {
  const problems: string[] = [];
  s.assessments.forEach((a, i) => {
    const at = `assessments.${i}`;
    if (a.kind === 'quiz') {
      if (!a.questions?.length) problems.push(`${at}: a quiz needs at least one question`);
      if (a.passMark !== undefined && a.passMark > 100) problems.push(`${at}.passMark: a quiz pass mark is a percent (0-100)`);
      const keys = new Set<string>();
      a.questions?.forEach((q, j) => {
        const qa = `${at}.questions.${j}`;
        if (keys.has(q.key)) problems.push(`${qa}.key: duplicate key "${q.key}"`);
        keys.add(q.key);
        const n = q.options?.length ?? 0;
        if (q.type === 'single' && (n < 2 || typeof q.answer !== 'number' || q.answer >= n)) problems.push(`${qa}: single choice needs 2+ options and the index of the right one`);
        if (q.type === 'multi' && (n < 2 || !Array.isArray(q.answer) || !q.answer.length || q.answer.some((x) => x >= n))) problems.push(`${qa}: multiple choice needs 2+ options and the indexes of the right ones`);
        if (q.type === 'true_false' && typeof q.answer !== 'boolean') problems.push(`${qa}: true/false needs answer true or false`);
        if (q.type === 'short_answer' && q.answer !== undefined) problems.push(`${qa}: short answers are marked by a trainer, leave answer out`);
      });
    } else {
      if (!a.rubric?.length) problems.push(`${at}: an ${a.kind} needs a rubric (FR-LMS-011/012)`);
      const max = (a.rubric ?? []).reduce((t, r) => t + r.maxScore, 0);
      if (a.passMark !== undefined && a.passMark > max) problems.push(`${at}.passMark: higher than the rubric total (${max})`);
    }
  });
  const fileIds = s.modules.flatMap((m) => m.lessons.map((l) => l.fileId).filter((x): x is string => !!x));
  if (fileIds.length) {
    const found = await db.select({ id: files.id }).from(files).where(inArray(files.id, fileIds));
    const ok = new Set(found.map((f) => f.id));
    fileIds.filter((f) => !ok.has(f)).forEach((f) => problems.push(`fileId ${f}: no such file`));
  }
  s.modules.forEach((m, i) =>
    m.lessons.forEach((l, j) => {
      if (l.kind === 'resource' && !l.fileId && !l.url) problems.push(`modules.${i}.lessons.${j}: a resource needs a file or a URL`);
      if ((l.kind === 'video_embed' || l.kind === 'link' || l.kind === 'live') && !l.url) problems.push(`modules.${i}.lessons.${j}: a ${l.kind} needs a URL`);
    }),
  );
  if (problems.length) throw new BadRequestException(problems);
}

/** Replaces a (draft) version's modules, lessons and assessments. */
export async function writeStructure(tx: Tx, versionId: string, s: StructureRequest) {
  await clearStructure(tx, versionId);
  for (const [mi, m] of s.modules.entries()) {
    const [mod] = await tx.insert(courseModules).values({ courseVersionId: versionId, position: mi + 1, title: m.title }).returning({ id: courseModules.id });
    if (m.lessons.length) {
      await tx.insert(lessons).values(
        m.lessons.map((l, li) => ({
          moduleId: mod.id,
          position: li + 1,
          kind: l.kind,
          content: { title: l.title, ...(l.body ? { body: l.body } : {}), ...(l.url ? { url: l.url } : {}) } satisfies LessonContent,
          fileId: l.fileId ?? null,
        })),
      );
    }
  }
  if (s.assessments.length) {
    await tx.insert(assessments).values(
      s.assessments.map((a) => ({
        courseVersionId: versionId,
        kind: a.kind,
        title: a.title,
        passMark: a.passMark === undefined ? null : String(a.passMark),
        questions: a.questions ?? null,
        rubric: a.rubric ?? null,
        dueRule: a.dueRule ?? null,
      })),
    );
  }
}

async function clearStructure(tx: Tx, versionId: string) {
  const mods = await tx.select({ id: courseModules.id }).from(courseModules).where(eq(courseModules.courseVersionId, versionId));
  if (mods.length) await tx.delete(lessons).where(inArray(lessons.moduleId, mods.map((m) => m.id)));
  await tx.delete(courseModules).where(eq(courseModules.courseVersionId, versionId));
  await tx.delete(assessments).where(eq(assessments.courseVersionId, versionId));
}

/** Reads a version's structure. Answer keys and lesson content are included only when asked for. */
export async function readStructure(db: Db, versionId: string, opts: { content: boolean; answerKeys: boolean }) {
  const mods = await db.select().from(courseModules).where(eq(courseModules.courseVersionId, versionId)).orderBy(asc(courseModules.position));
  const lessonRows = mods.length
    ? await db.select().from(lessons).where(inArray(lessons.moduleId, mods.map((m) => m.id))).orderBy(asc(lessons.position))
    : [];
  const assessmentRows = await db.select().from(assessments).where(eq(assessments.courseVersionId, versionId)).orderBy(asc(assessments.createdAt));
  return {
    modules: mods.map((m) => ({
      id: m.id,
      position: m.position,
      title: m.title,
      lessons: lessonRows
        .filter((l) => l.moduleId === m.id)
        .map((l) => {
          const c = (l.content ?? {}) as LessonContent;
          return { id: l.id, position: l.position, kind: l.kind, title: c.title, ...(opts.content ? { body: c.body ?? null, url: c.url ?? null, fileId: l.fileId } : {}) };
        }),
    })),
    assessments: assessmentRows.map((a) => ({
      id: a.id,
      kind: a.kind,
      title: a.title,
      passMark: a.passMark === null ? null : Number(a.passMark),
      dueRule: (a.dueRule ?? null) as DueRule | null,
      rubric: (a.rubric ?? null) as RubricItem[] | null,
      ...(opts.content
        ? {
            questions: ((a.questions ?? []) as Question[]).map((q) =>
              opts.answerKeys ? q : { key: q.key, type: q.type, prompt: q.prompt, options: q.options },
            ),
          }
        : {}),
    })),
  };
}

/** Copies one version's structure into another (FR-LMS-016 revise: the old version stays as it was). */
export async function copyStructure(tx: Tx, fromVersionId: string, toVersionId: string) {
  const s = await readStructure(tx, fromVersionId, { content: true, answerKeys: true });
  await writeStructure(tx, toVersionId, {
    modules: s.modules.map((m) => ({
      title: m.title ?? '',
      lessons: m.lessons.map((l) => ({
        kind: l.kind as StructureRequest['modules'][number]['lessons'][number]['kind'],
        title: l.title,
        body: l.body ?? undefined,
        url: l.url ?? undefined,
        fileId: l.fileId ?? undefined,
      })),
    })),
    assessments: s.assessments.map((a) => ({
      kind: a.kind as 'quiz' | 'assignment' | 'capstone',
      title: a.title ?? '',
      passMark: a.passMark ?? undefined,
      questions: a.questions as Question[] | undefined,
      rubric: a.rubric ?? undefined,
      dueRule: a.dueRule ?? undefined,
    })),
  });
}

/** All lesson ids of a version (for progress and completion). */
export async function lessonIds(db: Db, versionId: string) {
  const rows = await db
    .select({ id: lessons.id })
    .from(lessons)
    .innerJoin(courseModules, eq(courseModules.id, lessons.moduleId))
    .where(eq(courseModules.courseVersionId, versionId));
  return rows.map((r) => r.id);
}
