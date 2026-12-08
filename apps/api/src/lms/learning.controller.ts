import { Body, Controller, Get, HttpException, HttpStatus, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AttemptRequestSchema, CertificateVerificationSchema, MarkingRequestSchema, ProgressRequestSchema } from '@uddoyktahub/contracts';
import type { Request } from 'express';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { AuthGuard, RequireRoles, type AuthedRequest } from '../iam/auth.guard.js';
import { LearningService } from './learning.service.js';

/** EP-050/051: the learner's own enrolments. Ownership is the check, whatever role is active. */
@ApiTags('academy: learning')
@Controller('me/enrolments')
@UseGuards(AuthGuard)
export class MyLearningController {
  constructor(private readonly learning: LearningService) {}

  @Get()
  @ApiOperation({ summary: 'My courses and progress (EP-050, FR-LMS-009)' })
  list(@Req() req: AuthedRequest) {
    return this.learning.myEnrolments(req.auth.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'One enrolment: lessons of the version taken, my progress, attempts and certificate' })
  detail(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.learning.myEnrolment(req.auth.userId, id);
  }

  @Post(':id/progress')
  @ApiOperation({ summary: 'Mark a lesson complete (EP-051); may complete the course and issue the certificate' })
  @ApiBody({ schema: openapi(ProgressRequestSchema) })
  progress(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(ProgressRequestSchema)) body: z.infer<typeof ProgressRequestSchema>) {
    return this.learning.progress(req.auth, id, body.lessonId);
  }
}

/** EP-052/053: submissions and marking. */
@ApiTags('academy: learning')
@Controller()
@UseGuards(AuthGuard)
export class AssessmentsController {
  constructor(private readonly learning: LearningService) {}

  @Post('assessments/:id/attempts')
  @ApiOperation({ summary: 'Submit a quiz, assignment or capstone (EP-052, FR-LMS-010..012); quizzes are auto-scored' })
  @ApiBody({ schema: openapi(AttemptRequestSchema) })
  attempt(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(AttemptRequestSchema)) body: z.infer<typeof AttemptRequestSchema>) {
    return this.learning.attempt(req.auth, id, body, req.ip);
  }

  @Post('attempts/:id/marking')
  @RequireRoles('TRN')
  @ApiOperation({ summary: 'Mark with rubric and feedback (EP-053); assigned trainer only' })
  @ApiBody({ schema: openapi(MarkingRequestSchema) })
  mark(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(MarkingRequestSchema)) body: z.infer<typeof MarkingRequestSchema>) {
    return this.learning.mark(req.auth, id, body, req.ip);
  }
}

/** Simple per-IP limit for the public lookup (EP-054 "rate limited"): 30 lookups a minute. */
const WINDOW_MS = 60_000;
const LIMIT = 30;
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 10_000) hits.clear();
  return recent.length > LIMIT;
}

/** EP-054: anyone can check a certificate (FR-LMS-013). */
@ApiTags('academy: certificates')
@Controller('certificates')
export class CertificatesController {
  constructor(private readonly learning: LearningService) {}

  @Get('verify/:code')
  @ApiOperation({ summary: 'Public certificate verification (EP-054, FR-LMS-013); rate limited' })
  @ApiOkResponse({ schema: openapi(CertificateVerificationSchema) })
  verify(@Req() req: Request, @Param('code') code: string) {
    if (limited(req.ip ?? 'unknown')) throw new HttpException('Too many lookups; try again in a minute', HttpStatus.TOO_MANY_REQUESTS);
    if (!/^[A-Za-z0-9]{6,20}$/.test(code)) throw new HttpException('Not a certificate code', HttpStatus.BAD_REQUEST);
    return this.learning.verify(code);
  }
}
