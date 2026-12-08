import { Module } from '@nestjs/common';
import { IamModule } from '../iam/iam.module.js';
import { ListingsController, ListingsService } from './listings.js';
import { OrdersController, OrdersService } from './orders.js';
import { PaymentsController, PaymentsService } from './payments.js';
import { MarketPolicy } from './policy.js';
import { RfqsController, RfqsService } from './rfqs.js';
import { VerificationController, VerificationService } from './verification.js';

/** Marketplace, RFQ, orders and payments (SRS §4.6-4.8; blueprint EP-023/027/028, EP-070..108). */
@Module({
  imports: [IamModule],
  controllers: [VerificationController, ListingsController, RfqsController, OrdersController, PaymentsController],
  providers: [MarketPolicy, VerificationService, ListingsService, RfqsService, OrdersService, PaymentsService],
  exports: [PaymentsService, MarketPolicy],
})
export class MarketModule {}
