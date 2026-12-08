import {
  Body,
  Controller,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
  ServiceUnavailableException,
  UnprocessableEntityException,
  UseGuards,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CONSENT_DOCUMENTS,
  SendOtpRequestSchema,
  SendOtpResponseSchema,
  VerifyOtpRequestSchema,
  VerifyOtpResponseSchema,
  type SendOtpResponse,
} from '@uddoyktahub/contracts';
import { APIError } from 'better-auth/api';
import { fromNodeHeaders } from 'better-auth/node';
import { and, eq } from 'drizzle-orm';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { openapi, ZodPipe } from '../common/zod.pipe.js';
import { DB, type Database } from '../db/database.module.js';
import { consentRecords, roleAssignments, roles, sessions, userIdentities, users } from '../db/schema/index.js';
import { AccessService } from './access.service.js';
import { AuditService } from './audit.service.js';
import { OTP_TTL_SECONDS, type Auth } from './auth.factory.js';
import { AuthGuard, type AuthedRequest } from './auth.guard.js';
import { OtpThrottle } from './otp-throttle.js';
import { normalizeBdMobile } from './phone.js';
import { AUTH } from './tokens.js';
import { DevSmsSender, SMS_SENDER, type SmsSender } from './sms.js';
import { loadEnv } from '../config/env.js';

const BLOCKED = new Set(['suspended', 'closed']);

/** EP-002, EP-003, EP-006: phone OTP sign-up / sign-in and sign-out. */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly throttle = new OtpThrottle();

  constructor(
    @Inject(AUTH) private readonly auth: Auth | null,
    @Inject(DB) private readonly db: Database,
    private readonly access: AccessService,
    private readonly audit: AuditService,
    @Inject(SMS_SENDER) private readonly sms: SmsSender,
  ) {}

  private readonly demoEcho = loadEnv().OTP_DEMO_ECHO;

  private get ready(): Auth {
    if (!this.auth) throw new ServiceUnavailableException('Sign-in needs a database');
    return this.auth;
  }

  @Post('otp/send')
  @HttpCode(200)
  @ApiOperation({ summary: 'Send a 6-digit sign-in code by SMS (EP-002, FR-IAM-002)' })
  @ApiBody({ schema: openapi(SendOtpRequestSchema) })
  @ApiOkResponse({ schema: openapi(SendOtpResponseSchema) })
  async send(@Body(new ZodPipe(SendOtpRequestSchema)) body: z.infer<typeof SendOtpRequestSchema>, @Req() req: Request): Promise<SendOtpResponse> {
    const auth = this.ready;
    const phone = normalizeBdMobile(body.phoneNumber);
    if (!phone) throw new BadRequestException('Enter a valid Bangladesh mobile number');
    const wait = this.throttle.take(phone, req.ip ?? 'unknown');
    if (wait > 0) {
      throw new HttpException(`Too many codes requested. Try again in ${wait} seconds.`, HttpStatus.TOO_MANY_REQUESTS);
    }
    await auth.api.sendPhoneNumberOTP({ body: { phoneNumber: phone }, headers: fromNodeHeaders(req.headers) });
    // Same answer whether or not an account exists (no account enumeration).
    const res: SendOtpResponse = { sent: true, phoneNumber: phone, expiresInSeconds: OTP_TTL_SECONDS, retryAfterSeconds: OtpThrottle.COOLDOWN_MS / 1000 };
    // DEMO hosting without an SMS gateway: hand the code back (dev sender only, see OTP_DEMO_ECHO).
    if (this.demoEcho && this.sms instanceof DevSmsSender) {
      const code = this.sms.lastTo(phone)?.text.match(/\d{6}/)?.[0];
      if (code) res.demoCode = code;
    }
    return res;
  }

  @Post('otp/verify')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Verify the code and sign in; creates the account on first sign-in (EP-001/EP-003, FR-IAM-001/002/009)',
  })
  @ApiBody({ schema: openapi(VerifyOtpRequestSchema) })
  @ApiOkResponse({ schema: openapi(VerifyOtpResponseSchema), description: 'Sets the session cookie' })
  async verify(
    @Body(new ZodPipe(VerifyOtpRequestSchema)) body: z.infer<typeof VerifyOtpRequestSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const auth = this.ready;
    const phone = normalizeBdMobile(body.phoneNumber);
    if (!phone) throw new BadRequestException('Enter a valid Bangladesh mobile number');
    const [existing] = await this.db.select({ id: users.id, status: users.status }).from(users).where(eq(users.phoneNumber, phone));
    if (!existing && !(body.acceptTerms && body.acceptPrivacy)) {
      throw new UnprocessableEntityException('Accept the Terms and the Privacy Notice to create an account');
    }
    if (existing && BLOCKED.has(existing.status)) {
      await this.audit.record({ actorId: existing.id, action: 'auth.login', subjectType: 'user', subjectId: existing.id, outcome: 'denied', after: { reason: existing.status }, ip: req.ip });
      throw new ForbiddenException('This account cannot sign in. Contact support.');
    }

    let result;
    try {
      result = await auth.api.verifyPhoneNumber({ body: { phoneNumber: phone, code: body.code }, headers: fromNodeHeaders(req.headers), returnHeaders: true });
    } catch (err) {
      if (err instanceof APIError) {
        await this.audit.record({ actorId: existing?.id, action: 'auth.otp_verify', subjectType: 'user', subjectId: existing?.id, outcome: 'denied', ip: req.ip });
        throw new BadRequestException('The code is wrong or has expired. Request a new one.');
      }
      throw err;
    }
    for (const cookie of result.headers.getSetCookie()) res.append('Set-Cookie', cookie);
    const { token, user } = result.response as { token: string | null; user: { id: string } };
    const [session] = token ? await this.db.select({ id: sessions.id }).from(sessions).where(eq(sessions.token, token)) : [];
    if (!session) throw new BadRequestException('Could not start a session');

    const isNewUser = !existing;
    await this.db.transaction(async (tx) => {
      if (isNewUser) {
        const intent = body.intent ?? 'ENT';
        await tx
          .update(users)
          .set({ displayName: body.displayName ?? phone, preferredLocale: body.preferredLocale ?? 'bn', status: 'active', lastLoginAt: new Date() })
          .where(eq(users.id, user.id));
        await tx.insert(userIdentities).values({ userId: user.id, kind: 'mobile', valueNormalized: phone, verifiedAt: new Date(), isPrimary: true });
        const [role] = await tx.select({ id: roles.id }).from(roles).where(eq(roles.code, intent));
        if (role) await tx.insert(roleAssignments).values({ userId: user.id, roleId: role.id, validFrom: new Date() });
        await tx.insert(consentRecords).values([
          { userId: user.id, document: 'terms', documentVersion: CONSENT_DOCUMENTS.terms, accepted: true, channel: 'web', ip: ipOrNull(req.ip) },
          { userId: user.id, document: 'privacy', documentVersion: CONSENT_DOCUMENTS.privacy, accepted: true, channel: 'web', ip: ipOrNull(req.ip) },
        ]);
        await tx.update(sessions).set({ activeRole: intent }).where(eq(sessions.id, session.id));
      } else {
        await tx.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
        await tx
          .update(userIdentities)
          .set({ verifiedAt: new Date() })
          .where(and(eq(userIdentities.userId, user.id), eq(userIdentities.kind, 'mobile'), eq(userIdentities.valueNormalized, phone)));
      }
    });
    await this.audit.record({ actorId: user.id, action: isNewUser ? 'user.registered' : 'auth.login', subjectType: 'user', subjectId: user.id, outcome: 'success', ip: req.ip });
    return { isNewUser, me: await this.access.me(user.id, session.id) };
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Sign out: ends the current session (EP-006, FR-IAM-004)' })
  async logout(@Req() req: AuthedRequest, @Res({ passthrough: true }) res: Response) {
    const result = await this.ready.api.signOut({ headers: fromNodeHeaders(req.headers), returnHeaders: true });
    for (const cookie of result.headers.getSetCookie()) res.append('Set-Cookie', cookie);
    await this.audit.record({ actorId: req.auth.userId, actorRole: req.auth.activeRole, action: 'auth.logout', subjectType: 'session', subjectId: req.auth.sessionId, outcome: 'success', ip: req.ip });
    return { signedOut: true };
  }
}

const ipOrNull = (ip: string | undefined) => (ip && /^[0-9a-f.:]+$/i.test(ip) ? ip : null);
