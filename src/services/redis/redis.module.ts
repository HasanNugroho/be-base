import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RedisService } from './redis.service';
import { SessionService } from './session.service';

/**
 * Redis Module
 * 
 * Provides Redis caching functionality for the application.
 * Features:
 * - Multi-layer caching for itinerary generation
 * - Configurable TTL for different cache layers
 * - Cache statistics and monitoring
 * - Automatic connection management
 * - Session management for active token validation
 */
@Global()
@Module({
  imports: [ConfigModule],
  providers: [RedisService, SessionService],
  exports: [RedisService, SessionService],
})
export class RedisModule { }
