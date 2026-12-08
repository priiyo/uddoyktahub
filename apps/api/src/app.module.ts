import { Module } from '@nestjs/common';
import { DatabaseModule } from './db/database.module.js';
import { HealthModule } from './health/health.module.js';
import { IamModule } from './iam/iam.module.js';
import { LmsModule } from './lms/lms.module.js';
import { MarketModule } from './market/market.module.js';

/**
 * Root module. Feature modules map 1:1 to SRS modules (blueprint 04/05) and are added here one by
 * one: IAM, ORG, LMS (Academy), BIZ (Business Studio), MKT, ORD, PAY, COM, ADM ...
 */
@Module({
  imports: [DatabaseModule, HealthModule, IamModule, LmsModule, MarketModule],
})
export class AppModule {}
