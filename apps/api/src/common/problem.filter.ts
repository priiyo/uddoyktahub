import { ArgumentsHost, Catch, HttpException, HttpStatus, Logger, type ExceptionFilter } from '@nestjs/common';
import type { Problem } from '@uddoyktahub/contracts';
import type { Request, Response } from 'express';

/** Turns every error into an RFC 9457 problem+json body; internal errors never leak details. */
@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly logger = new Logger('ProblemFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    if (status >= 500) this.logger.error(exception);

    let detail: string | undefined;
    if (exception instanceof HttpException && status < 500) {
      const body = exception.getResponse();
      const message = typeof body === 'string' ? body : (body as { message?: unknown }).message;
      detail = Array.isArray(message) ? message.join('; ') : typeof message === 'string' ? message : undefined;
    }
    const problem: Problem = {
      type: 'about:blank',
      title: HttpStatus[status]?.toString().replaceAll('_', ' ').toLowerCase() ?? 'error',
      status,
      ...(detail ? { detail } : {}),
      instance: req.originalUrl,
    };
    res.status(status).type('application/problem+json').json(problem);
  }
}
