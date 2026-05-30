import { Module } from '@nestjs/common';
import { ConfigModule } from './configs/config.module';
import { CommonModule } from './common/common.module';
import { ResilienceModule } from './common/resilience/resilience.module';
import { AuthModule } from './modules/auth/auth.module';
import { RedisModule } from './services/redis/redis.module';
import { PrismaModule } from './services/prisma/prisma.module';

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    RedisModule,
    CommonModule,
    ResilienceModule,
    AuthModule,
  ],
})
export class AppModule { }
