import { Module, Global } from '@nestjs/common';
import { APP_INTERCEPTOR, APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { RedisModule } from '../services/redis/redis.module';
import { PrismaModule } from '../services/prisma/prisma.module';
import { ThrottleGuard } from './guards/throttle.guard';
import { RolesGuard } from './guards/roles.guard';
import { IdempotencyGuard } from './guards/idempotency.guard';
import { IdempotencyService } from './services/idempotency.service';
import { IdempotencyCleanupService } from './services/idempotency-cleanup.service';
import { IdempotencyInterceptor } from './interceptors/idempotency.interceptor';
import { HealthController } from './controllers/health.controller';

@Global()
@Module({
  imports: [RedisModule, PrismaModule, ScheduleModule.forRoot()],
  controllers: [HealthController],
  providers: [
    ThrottleGuard,
    RolesGuard,
    IdempotencyService,
    IdempotencyCleanupService,
    // Idempotency guard runs before route handlers
    {
      provide: APP_GUARD,
      useClass: IdempotencyGuard,
    },
    // Idempotency interceptor captures responses for caching
    {
      provide: APP_INTERCEPTOR,
      useClass: IdempotencyInterceptor,
    },
  ],
  exports: [ThrottleGuard, RolesGuard, IdempotencyService],
})
export class CommonModule { }
