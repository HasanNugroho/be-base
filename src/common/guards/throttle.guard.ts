import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { THROTTLE_KEY } from '../constants/throttle.constant';
import { RedisService } from '../../services/redis/redis.service';

interface ThrottleRecord {
  count: number;
  resetTime: number;
}

@Injectable()
export class ThrottleGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly redis: RedisService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const throttleOptions = this.reflector.get<{ limit: number; ttl: number }>(
      THROTTLE_KEY,
      context.getHandler(),
    );

    if (!throttleOptions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const identifier = this.getIdentifier(request);
    const now = Date.now();
    const { limit, ttl } = throttleOptions;
    const ttlMs = ttl * 1000;
    const cacheKey = `throttle:${identifier}`;

    // Get current record from Redis
    const record = (await this.redis.get(cacheKey)) as ThrottleRecord | null;

    if (!record || now > record.resetTime) {
      // Reset count with new TTL
      const newRecord: ThrottleRecord = {
        count: 1,
        resetTime: now + ttlMs,
      };
      await this.redis.set(cacheKey, newRecord, ttl);
      return true;
    }

    if (record.count >= limit) {
      throw new ForbiddenException(
        `Terlalu banyak permintaan. Maksimal ${limit} permintaan per ${ttl} detik.`,
      );
    }

    // Increment count
    record.count++;
    await this.redis.set(cacheKey, record, ttl);
    return true;
  }

  private getIdentifier(request: any): string {
    const userId = request.user?.userId;
    const ip = request.ip || request.connection.remoteAddress;
    return userId ? `user:${userId}` : `ip:${ip}`;
  }
}
