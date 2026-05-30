import { Injectable, Logger, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../services/prisma/prisma.service';
import { RedisService } from '../../services/redis/redis.service';

export type IdempotencyOperationType =
  | 'TOPUP'
  | 'ORDER_CREATE'
  | 'ORDER_STATUS'
  | 'ADDITIONAL_PAYMENT'
  | 'PAYOUT'
  | string; // Make generic for base template

export interface IdempotencyCheckResult {
  shouldProcess: boolean;
  cachedResponse?: any;
  isProcessing?: boolean;
}

export interface IdempotencyStoreOptions {
  key: string;
  operationType: IdempotencyOperationType;
  userId?: string;
  resourceId?: string;
  requestHash?: string;
  response: any;
}

@Injectable()
export class IdempotencyService {
  private readonly logger = new Logger(IdempotencyService.name);
  private readonly REDIS_PREFIX = 'idempotency:';
  private readonly TTL_SECONDS = 86400; // 24 hours

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /**
   * Check if request is a duplicate and return cached response if available.
   * Uses Redis for fast lookup, falls back to database for persistence.
   *
   * @param key - Idempotency key (UUID v4)
   * @param operationType - Type of operation being performed
   * @returns Check result indicating whether to proceed or replay
   */
  async checkAndReplay(
    key: string | undefined,
    operationType: IdempotencyOperationType,
  ): Promise<IdempotencyCheckResult> {
    if (!key) {
      return { shouldProcess: true };
    }

    // Validate UUID v4 format
    if (!this.isValidUUID(key)) {
      this.logger.warn(`Invalid idempotency key format: ${key}`);
      return { shouldProcess: true };
    }

    const redisKey = this.getRedisKey(key, operationType);

    // Step 1: Check Redis (fast path)
    try {
      const cached = await this.redis.get(redisKey);
      if (cached) {
        this.logger.log(`Idempotency cache hit (Redis): ${operationType}:${key}`);
        return { shouldProcess: false, cachedResponse: cached };
      }
    } catch (error) {
      this.logger.error('Redis error during idempotency check:', error);
      // Fall through to database check
    }

    // Step 2: Check Database (persistent storage)
    try {
      const dbRecord = await this.prisma.idempotencyKey.findUnique({
        where: {
          idx_idempotency_key_operation: {
            key,
            operation_type: operationType,
          },
        },
      });

      if (dbRecord) {
        // Check if expired
        if (new Date() > dbRecord.expires_at) {
          this.logger.log(`Idempotency key expired: ${operationType}:${key}`);
          // Delete expired record and allow processing
          await this.deleteIdempotencyRecord(key, operationType);
          return { shouldProcess: true };
        }

        // Handle different statuses
        if (dbRecord.status === 'PROCESSING') {
          this.logger.log(`Idempotency key in progress: ${operationType}:${key}`);
          return { shouldProcess: false, isProcessing: true };
        }

        if (dbRecord.status === 'COMPLETED' && dbRecord.response_payload) {
          this.logger.log(`Idempotency replay (DB): ${operationType}:${key}`);
          // Re-populate Redis for faster future lookups
          await this.redis.set(redisKey, dbRecord.response_payload, this.TTL_SECONDS);
          return { shouldProcess: false, cachedResponse: dbRecord.response_payload };
        }

        // Failed or incomplete - allow retry
        if (dbRecord.status === 'FAILED') {
          this.logger.log(`Retrying failed operation: ${operationType}:${key}`);
          await this.deleteIdempotencyRecord(key, operationType);
          return { shouldProcess: true };
        }
      }
    } catch (error) {
      this.logger.error('Database error during idempotency check:', error);
      // Fail open - allow processing on DB error
      return { shouldProcess: true };
    }

    return { shouldProcess: true };
  }

  /**
   * Mark operation as processing to prevent concurrent duplicate requests.
   * Uses Redis SET NX for distributed locking.
   *
   * @param key - Idempotency key
   * @param operationType - Type of operation
   * @param userId - Optional user ID for tracking
   * @returns true if successfully marked, false if already processing
   */
  async markProcessing(
    key: string,
    operationType: IdempotencyOperationType,
    userId?: string,
  ): Promise<boolean> {
    if (!key || !this.isValidUUID(key)) {
      return true; // Allow processing if no valid key
    }

    const redisKey = this.getRedisKey(key, operationType);

    // Try to set processing flag in Redis with NX (only if not exists)
    try {
      const processingFlag = { status: 'PROCESSING', startedAt: new Date().toISOString() };
      const client = this.redis.getClient();
      const setNxResult = await client.setnx(redisKey, JSON.stringify(processingFlag));
      if (setNxResult) {
        await client.expire(redisKey, this.TTL_SECONDS);
      }
    } catch (error) {
      this.logger.error('Error setting Redis processing flag:', error);
    }

    // Create processing record in database
    try {
      const expiresAt = new Date(Date.now() + this.TTL_SECONDS * 1000);

      await this.prisma.idempotencyKey.create({
        data: {
          key,
          operation_type: operationType,
          user_id: userId,
          status: 'PROCESSING',
          expires_at: expiresAt,
        },
      });

      this.logger.log(`Marked processing: ${operationType}:${key}`);
      return true;
    } catch (error: any) {
      // Unique constraint violation = already exists
      if (error.code === 'P2002') {
        this.logger.warn(`Duplicate idempotency key detected: ${operationType}:${key}`);
        return false;
      }

      this.logger.error('Error marking processing in DB:', error);
      // Fail open on DB error
      return true;
    }
  }

  /**
   * Store successful response for idempotency replay.
   * Updates both Redis (fast) and Database (persistent).
   *
   * @param options - Store options including key, response, etc.
   */
  async store(options: IdempotencyStoreOptions): Promise<void> {
    const { key, operationType, userId, resourceId, requestHash, response } = options;

    if (!key || !this.isValidUUID(key)) {
      return;
    }

    const redisKey = this.getRedisKey(key, operationType);
    const expiresAt = new Date(Date.now() + this.TTL_SECONDS * 1000);

    // Store in Redis (fast lookup)
    try {
      await this.redis.set(redisKey, response, this.TTL_SECONDS);
    } catch (error) {
      this.logger.error('Error storing in Redis:', error);
      // Continue to DB storage even if Redis fails
    }

    // Update in Database (persistent)
    try {
      await this.prisma.idempotencyKey.update({
        where: {
          idx_idempotency_key_operation: {
            key,
            operation_type: operationType,
          },
        },
        data: {
          user_id: userId,
          resource_id: resourceId,
          request_hash: requestHash,
          response_payload: response,
          status: 'COMPLETED',
          expires_at: expiresAt,
        },
      });

      this.logger.log(`Stored idempotency response: ${operationType}:${key}`);
    } catch (error) {
      this.logger.error('Error updating idempotency record:', error);
    }
  }

  /**
   * Mark operation as failed (allows retry).
   *
   * @param key - Idempotency key
   * @param operationType - Type of operation
   */
  async markFailed(
    key: string,
    operationType: IdempotencyOperationType,
  ): Promise<void> {
    if (!key || !this.isValidUUID(key)) {
      return;
    }

    try {
      await this.prisma.idempotencyKey.update({
        where: {
          idx_idempotency_key_operation: {
            key,
            operation_type: operationType,
          },
        },
        data: {
          status: 'FAILED',
        },
      });

      this.logger.log(`Marked failed: ${operationType}:${key}`);
    } catch (error) {
      this.logger.error('Error marking failed:', error);
    }
  }

  /**
   * Cleanup expired idempotency keys from database.
   * Should be called by a scheduled cron job.
   */
  async cleanupExpired(): Promise<number> {
    try {
      const result = await this.prisma.idempotencyKey.deleteMany({
        where: {
          expires_at: {
            lt: new Date(),
          },
        },
      });

      this.logger.log(`Cleaned up ${result.count} expired idempotency keys`);
      return result.count;
    } catch (error) {
      this.logger.error('Error cleaning up expired keys:', error);
      return 0;
    }
  }

  /**
   * Generate Redis key for idempotency storage.
   */
  private getRedisKey(key: string, operationType: IdempotencyOperationType): string {
    return `${this.REDIS_PREFIX}${operationType}:${key}`;
  }

  /**
   * Delete idempotency record from both Redis and Database.
   */
  private async deleteIdempotencyRecord(
    key: string,
    operationType: IdempotencyOperationType,
  ): Promise<void> {
    const redisKey = this.getRedisKey(key, operationType);

    // Delete from Redis
    try {
      await this.redis.del(redisKey);
    } catch (error) {
      this.logger.error('Error deleting from Redis:', error);
    }

    // Delete from Database
    try {
      await this.prisma.idempotencyKey.delete({
        where: {
          idx_idempotency_key_operation: {
            key,
            operation_type: operationType,
          },
        },
      });
    } catch (error) {
      this.logger.error('Error deleting from database:', error);
    }
  }

  /**
   * Validate UUID v4 format.
   */
  private isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  /**
   * Compute SHA256 hash of request body for verification.
   */
  computeRequestHash(body: any): string {
    if (!body) return '';
    const crypto = require('crypto');
    const str = typeof body === 'string' ? body : JSON.stringify(body);
    return crypto.createHash('sha256').update(str).digest('hex');
  }
}
