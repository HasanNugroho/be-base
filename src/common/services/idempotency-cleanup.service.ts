import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { IdempotencyService } from './idempotency.service';

@Injectable()
export class IdempotencyCleanupService {
  private readonly logger = new Logger(IdempotencyCleanupService.name);

  constructor(private readonly idempotencyService: IdempotencyService) {}

  /**
   * Cleanup expired idempotency keys daily at 3 AM.
   * This prevents the database from growing indefinitely.
   */
  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async handleCleanup(): Promise<void> {
    this.logger.log('Starting scheduled cleanup of expired idempotency keys...');

    try {
      const deletedCount = await this.idempotencyService.cleanupExpired();
      this.logger.log(`Cleanup completed. Deleted ${deletedCount} expired idempotency keys.`);
    } catch (error) {
      this.logger.error('Failed to cleanup expired idempotency keys:', error);
    }
  }

  /**
   * Manual cleanup endpoint - can be called via admin API.
   */
  async manualCleanup(): Promise<{ deletedCount: number }> {
    this.logger.log('Starting manual cleanup of expired idempotency keys...');

    try {
      const deletedCount = await this.idempotencyService.cleanupExpired();
      this.logger.log(`Manual cleanup completed. Deleted ${deletedCount} expired idempotency keys.`);
      return { deletedCount };
    } catch (error) {
      this.logger.error('Failed to manually cleanup expired idempotency keys:', error);
      throw error;
    }
  }
}
