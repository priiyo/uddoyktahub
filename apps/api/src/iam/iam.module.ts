import { Logger, Module } from '@nestjs/common';
import { DB, type Database } from '../db/database.module.js';
import { outboundMessages } from '../db/schema/index.js';
import { loadEnv } from '../config/env.js';
import { AccessService } from './access.service.js';
import { AuditService } from './audit.service.js';
import { AuthController } from './auth.controller.js';
import { createAuth } from './auth.factory.js';
import { AuthGuard } from './auth.guard.js';
import { MeController } from './me.controller.js';
import { RolesController } from './roles.controller.js';
import { DevSmsSender, SMS_SENDER, type SmsSender } from './sms.js';
import { AUTH } from './tokens.js';

const logger = new Logger('IamModule');

/** Identity and access (SRS §4.1): phone OTP sign-in, sessions, roles, consents. */
@Module({
  controllers: [AuthController, MeController, RolesController],
  providers: [
    { provide: SMS_SENDER, useFactory: (): SmsSender => new DevSmsSender() },
    {
      provide: AUTH,
      inject: [DB, SMS_SENDER],
      useFactory: (db: Database | null, sms: SmsSender) => {
        if (!db) return null;
        const env = loadEnv();
        if (env.NODE_ENV === 'production' && sms.provider === 'dev') {
          logger.warn('SMS_PROVIDER=dev: sign-in codes are written to the log, not sent. DEMO only.');
        }
        return createAuth(db, env, async (to, code) => {
          // Separate OTP template (SRS §5.4). The code itself is never stored in outbound_messages.
          const text = `UddoyktaHub code: ${code}. Valid 5 minutes. Do not share it. / উদ্যোক্তাহাব কোড: ${code}। ৫ মিনিট বৈধ। কাউকে বলবেন না।`;
          const { providerRef } = await sms.send({ to, templateCode: 'otp.sign_in', text });
          await db.insert(outboundMessages).values({ channel: 'sms', recipientNormalized: to, templateCode: 'otp.sign_in', provider: sms.provider, providerRef, status: 'sent', attempts: 1 });
        });
      },
    },
    AccessService,
    AuditService,
    AuthGuard,
  ],
  exports: [AUTH, AccessService, AuditService, AuthGuard, SMS_SENDER],
})
export class IamModule {}
