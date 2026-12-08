import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  ServiceUnavailableException,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { RoleCode } from '@uddoyktahub/contracts';
import { fromNodeHeaders } from 'better-auth/node';
import type { Request } from 'express';
import { AccessService } from './access.service.js';
import { AuditService } from './audit.service.js';
import { AUTH } from './tokens.js';
import type { Auth } from './auth.factory.js';

export interface AuthContext {
  userId: string;
  sessionId: string;
  status: string;
  activeRole: RoleCode | null;
  activeOrgId: string | null;
}
export type AuthedRequest = Request & { auth: AuthContext };

const ROLES_KEY = 'uh:roles';
/** Only these roles (as the ACTIVE role, FR-IAM-008) may call the handler. */
export const RequireRoles = (...roles: RoleCode[]) => SetMetadata(ROLES_KEY, roles);

const BLOCKED = new Set(['suspended', 'closed']);

/**
 * Requires a valid session (FR-IAM-004). Suspended or closed accounts are refused (FR-IAM-011).
 * With @RequireRoles, the active role must be one of them; refusals are audited (FR-IAM-007).
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(AUTH) private readonly auth: Auth | null,
    private readonly access: AccessService,
    private readonly audit: AuditService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    if (!this.auth) throw new ServiceUnavailableException('Sign-in needs a database');
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const data = await this.auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!data) throw new UnauthorizedException('Sign in first');
    const me = await this.access.me(data.user.id, data.session.id);
    req.auth = { userId: me.user.id, sessionId: data.session.id, status: me.user.status, activeRole: me.activeRole, activeOrgId: me.activeOrgId };

    const needed = this.reflector.getAllAndOverride<RoleCode[] | undefined>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    const blocked = BLOCKED.has(me.user.status);
    const roleOk = !needed || (me.activeRole !== null && needed.includes(me.activeRole));
    if (blocked || !roleOk) {
      await this.audit.record({
        actorId: me.user.id,
        actorRole: me.activeRole,
        orgId: me.activeOrgId,
        action: 'access.denied',
        subjectType: 'endpoint',
        outcome: 'denied',
        after: { path: req.originalUrl, method: req.method, reason: blocked ? `account ${me.user.status}` : `needs ${needed?.join('|')}` },
        ip: req.ip,
      });
      throw new ForbiddenException(blocked ? 'This account cannot use this feature right now' : 'Your active role cannot do this');
    }
    return true;
  }
}
