import { Module } from '@nestjs/common';
import { IamModule } from '../iam/iam.module.js';
import { MarketModule } from '../market/market.module.js';
import { BatchesController, CohortsController } from './cohorts.controller.js';
import { CohortsService } from './cohorts.service.js';
import { CoursesController } from './courses.controller.js';
import { CoursesService } from './courses.service.js';
import { AssessmentsController, CertificatesController, MyLearningController } from './learning.controller.js';
import { LearningService } from './learning.service.js';
import { ProgrammesController } from './programmes.controller.js';

/** Academy, course and cohort management (SRS §4.4, blueprint EP-037..054). */
@Module({
  imports: [IamModule, MarketModule],
  controllers: [BatchesController, CoursesController, ProgrammesController, CohortsController, MyLearningController, AssessmentsController, CertificatesController],
  providers: [CoursesService, CohortsService, LearningService],
})
export class LmsModule {}
