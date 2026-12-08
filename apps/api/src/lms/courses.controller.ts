import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, ParseUUIDPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CourseListSchema, CourseQuerySchema, CreateCourseRequestSchema, StructureRequestSchema, TransitionRequestSchema } from '@uddoyktahub/contracts';
import type { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { AuthGuard, RequireRoles, type AuthedRequest } from '../iam/auth.guard.js';
import { CoursesService } from './courses.service.js';

/** EP-037..040: course catalogue, authoring and the review/publication lifecycle. */
@ApiTags('academy: courses')
@Controller('courses')
export class CoursesController {
  constructor(private readonly courses: CoursesService) {}

  @Get()
  @ApiOperation({ summary: 'Public course catalogue: published courses (EP-037)' })
  @ApiOkResponse({ schema: openapi(CourseListSchema) })
  list(@Query(new ZodPipe(CourseQuerySchema)) q: z.infer<typeof CourseQuerySchema>) {
    return this.courses.list(q);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Public course page with the outline of its latest published version' })
  detail(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.courses.publicDetail(id);
  }

  @Post()
  @UseGuards(AuthGuard)
  @RequireRoles('ADM', 'TRN')
  @ApiOperation({ summary: 'Create a course; starts as version 1 draft (EP-038, FR-LMS-001)' })
  @ApiBody({ schema: openapi(CreateCourseRequestSchema) })
  create(@Req() req: AuthedRequest, @Body(new ZodPipe(CreateCourseRequestSchema)) body: z.infer<typeof CreateCourseRequestSchema>) {
    return this.courses.create(req.auth, body, req.ip);
  }

  @Get(':id/versions/:v')
  @UseGuards(AuthGuard)
  @RequireRoles('ADM', 'TRN', 'AUD')
  @ApiOperation({ summary: 'Staff view of one version with content and answer keys (owning trainer, admin, auditor)' })
  version(@Req() req: AuthedRequest, @Param('id', new ParseUUIDPipe()) id: string, @Param('v', ParseIntPipe) v: number) {
    return this.courses.version(req.auth, id, v);
  }

  @Put(':id/versions/:v/structure')
  @UseGuards(AuthGuard)
  @RequireRoles('ADM', 'TRN')
  @ApiOperation({ summary: 'Save modules, lessons, resources and assessments of a draft version (EP-039)' })
  @ApiBody({ schema: openapi(StructureRequestSchema) })
  structure(
    @Req() req: AuthedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('v', ParseIntPipe) v: number,
    @Body(new ZodPipe(StructureRequestSchema)) body: z.infer<typeof StructureRequestSchema>,
  ) {
    return this.courses.saveStructure(req.auth, id, v, body, req.ip);
  }

  @Post(':id/versions/:v/transition')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @RequireRoles('ADM', 'TRN')
  @ApiOperation({ summary: 'Submit / publish / reject / retire / revise a version (EP-040, FR-LMS-016); reviewer ≠ submitter' })
  @ApiBody({ schema: openapi(TransitionRequestSchema) })
  transition(
    @Req() req: AuthedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('v', ParseIntPipe) v: number,
    @Body(new ZodPipe(TransitionRequestSchema)) body: z.infer<typeof TransitionRequestSchema>,
  ) {
    return this.courses.transition(req.auth, id, v, body, req.ip);
  }
}
