import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { HealthSchema, type Health } from '@uddoyktahub/contracts';
import type { Response } from 'express';
import { z } from 'zod';
import { HealthService } from './health.service.js';

const healthJsonSchema = z.toJSONSchema(HealthSchema, { target: 'openapi-3.0' }) as Record<string, unknown>;

@ApiTags('system')
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Is the API up, and can it reach the database?' })
  @ApiOkResponse({ description: 'API and its dependencies are fine', schema: healthJsonSchema })
  @ApiServiceUnavailableResponse({ description: 'API is up but the database is unreachable', schema: healthJsonSchema })
  async get(@Res({ passthrough: true }) res: Response): Promise<Health> {
    const result = await this.health.check();
    if (result.status !== 'ok') res.status(HttpStatus.SERVICE_UNAVAILABLE);
    return result;
  }
}
