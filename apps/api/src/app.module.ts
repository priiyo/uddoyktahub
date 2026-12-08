import { Module } from '@nestjs/common';
import { DatabaseModule } from './db/database.module.js';
import { HealthModule } from './health/health.module.js';
import { IamModule } from './iam/iam.module.js';
import { LmsModule } from './lms/lms.module.js';
import { MarketModule } from './market/market.module.js';
import { EntModule } from './ent/ent.js';
import { BizModule } from './biz/biz.js';
import { SubModule } from './sub/sub.js';
import { GrowModule } from './grow/grow.js';
import { AiModule } from './ai/ai.js';
import { NotifyModule } from './com/notify.js';
import { ComModule } from './com/com.js';
import { AdminModule } from './admin/admin.module.js';
import { AnlModule } from './anl/anl.js';

/**
 * Root module. Feature modules map 1:1 to SRS modules (blueprint 04/05) and are added here one by
 * one: IAM, ORG, LMS (Academy), BIZ (Business Studio), MKT, ORD, PAY, COM, ADM ...
 */
@Module({
  imports: [DatabaseModule, NotifyModule, HealthModule, IamModule, LmsModule, MarketModule, EntModule, BizModule, SubModule, GrowModule, AiModule, ComModule, AdminModule, AnlModule],
})
export class AppModule {}
