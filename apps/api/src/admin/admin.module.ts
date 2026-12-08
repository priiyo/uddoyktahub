import { Module } from '@nestjs/common';
import { IamModule } from '../iam/iam.module.js';
import { SubModule } from '../sub/sub.js';
import { ApprovalsController, ApprovalsService } from './approvals.js';
import { GovController, GovService } from './gov.js';
import { AdminUsersController, AdminUsersService } from './users.js';

/** Admin, approvals (maker-checker), finance proposals and governance desks (SRS §4.13, §4.14). */
@Module({
  imports: [IamModule, SubModule],
  controllers: [AdminUsersController, ApprovalsController, GovController],
  providers: [AdminUsersService, ApprovalsService, GovService],
})
export class AdminModule {}
