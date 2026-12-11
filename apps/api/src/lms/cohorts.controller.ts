import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AttendanceRequestSchema, CohortStaffRequestSchema, CreateCohortRequestSchema, EnrolRequestSchema, OpenBatchesQuerySchema } from '@uddoyktahub/contracts';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { AuthGuard, RequireRoles, type AuthedRequest } from '../iam/auth.guard.js';
import { CohortsService } from './cohorts.service.js';

/** Public: batches anyone can book now, with delivery mode, venue, district, seats left and fee (FR-LMS-003/006/007). */
@ApiTags('academy: cohorts')
@Controller('batches')
export class BatchesController {
  constructor(private readonly cohorts: CohortsService) {}

  @Get()
  @ApiOperation({ summary: 'Open batches (online, offline, hybrid) that take self-enrolment now' })
  list(@Query(new ZodPipe(OpenBatchesQuerySchema)) q: z.infer<typeof OpenBatchesQuerySchema>) {
    return this.cohorts.openBatches(q);
  }
}

/** EP-043..046, EP-049: cohorts, staff, enrolment and attendance. */
@ApiTags('academy: cohorts')
@Controller('cohorts')
@UseGuards(AuthGuard)
export class CohortsController {
  constructor(private readonly cohorts: CohortsService) {}

  @Post()
  @RequireRoles('INS')
  @ApiOperation({ summary: 'Create a cohort against an approved programme (EP-043, FR-LMS-004/007)' })
  @ApiBody({ schema: openapi(CreateCohortRequestSchema) })
  create(@Req() req: AuthedRequest, @Body(new ZodPipe(CreateCohortRequestSchema)) body: z.infer<typeof CreateCohortRequestSchema>) {
    return this.cohorts.create(req.auth, body, req.ip);
  }

  @Get(':id')
  @RequireRoles('INS', 'TRN', 'ADM', 'AUD')
  @ApiOperation({ summary: 'Cohort detail and dashboard totals (EP-044, FR-LMS-014); phone numbers masked' })
  detail(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.cohorts.detail(req.auth, id);
  }

  @Put(':id/staff')
  @RequireRoles('INS', 'ADM')
  @ApiOperation({ summary: 'Assign trainers, mentors and coordinators (EP-045, FR-LMS-005)' })
  @ApiBody({ schema: openapi(CohortStaffRequestSchema) })
  staff(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(CohortStaffRequestSchema)) body: z.infer<typeof CohortStaffRequestSchema>) {
    return this.cohorts.setStaff(req.auth, id, body, req.ip);
  }

  @Post(':id/enrolments')
  @RequireRoles('INS', 'ENT')
  @ApiOperation({ summary: 'Nominate / invite (institution) or self-enrol / accept invitation (learner) (EP-046, FR-LMS-006/007). A paid open batch returns a payment intent; the seat is confirmed by the verified gateway callback' })
  @ApiBody({ schema: openapi(EnrolRequestSchema) })
  enrol(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(EnrolRequestSchema)) body: z.infer<typeof EnrolRequestSchema>) {
    return this.cohorts.enrol(req.auth, id, body, req.ip);
  }

  @Put(':id/attendance')
  @RequireRoles('TRN', 'INS')
  @ApiOperation({ summary: 'Record attendance for a session date (EP-049, FR-LMS-008)' })
  @ApiBody({ schema: openapi(AttendanceRequestSchema) })
  attendance(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(AttendanceRequestSchema)) body: z.infer<typeof AttendanceRequestSchema>) {
    return this.cohorts.attendance(req.auth, id, body, req.ip);
  }
}
