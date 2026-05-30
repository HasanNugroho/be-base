import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '../../configs/config.module';
import { RedisModule } from '../../services/redis/redis.module';
import { RetryService } from './retry.service';
import { CircuitBreakerService } from './circuit-breaker.service';
import { CompensatingService } from './compensating.service';

@Global()
@Module({
  imports: [ConfigModule, RedisModule],
  providers: [RetryService, CircuitBreakerService, CompensatingService],
  exports: [RetryService, CircuitBreakerService, CompensatingService],
})
export class ResilienceModule {}
