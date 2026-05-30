import { Injectable, Logger } from '@nestjs/common';

export interface CompensatingOptions {
  logCompensation?: boolean;
  compensationTimeoutMs?: number;
}

export interface CompensatingContext {
  operationId?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class CompensatingService {
  private readonly logger = new Logger(CompensatingService.name);

  /**
   * Execute a function with compensating action for rollback
   * If the main function fails, the compensation function will be executed
   * @param fn - Main function to execute
   * @param compensation - Compensation function to execute on failure
   * @param context - Context for the operation
   * @param options - Compensating options
   * @returns Result of the main function
   */
  async executeWithCompensation<T>(
    fn: () => Promise<T>,
    compensation: (error: Error, context: CompensatingContext) => Promise<void>,
    context?: CompensatingContext,
    options?: CompensatingOptions,
  ): Promise<T> {
    const operationId = context?.operationId || `op-${Date.now()}`;
    const logCompensation = options?.logCompensation ?? true;
    const compensationTimeoutMs = options?.compensationTimeoutMs ?? 30000; // 30 seconds default

    this.logger.log(`Starting operation: ${operationId}`);

    try {
      const result = await fn();
      this.logger.log(`Operation succeeded: ${operationId}`);
      return result;
    } catch (error) {
      const errorObj = error as Error;
      this.logger.error(
        `Operation failed: ${operationId}. Error: ${errorObj.message}`,
      );

      // Execute compensation
      if (logCompensation) {
        this.logger.log(`Executing compensation for: ${operationId}`);
      }

      try {
        // Execute compensation with timeout
        await Promise.race([
          compensation(errorObj, context || {}),
          new Promise((_, reject) =>
            setTimeout(
              () => reject(new Error('Compensation timeout')),
              compensationTimeoutMs,
            ),
          ),
        ]);

        if (logCompensation) {
          this.logger.log(`Compensation succeeded for: ${operationId}`);
        }
      } catch (compensationError) {
        const compError = compensationError as Error;
        this.logger.error(
          `Compensation failed for: ${operationId}. Error: ${compError.message}`,
        );

        // Re-throw the original error, but log the compensation failure
        throw new Error(
          `Operation failed and compensation also failed. Original error: ${errorObj.message}. Compensation error: ${compError.message}`,
        );
      }

      // Re-throw the original error after successful compensation
      throw errorObj;
    }
  }

  /**
   * Execute multiple operations with compensating actions in a transaction-like manner
   * If any operation fails, all previous compensations will be executed in reverse order
   * @param operations - Array of operations with their compensations
   * @param context - Context for the operations
   * @returns Results of all operations
   */
  async executeWithCompensations<T>(
    operations: Array<{
      fn: () => Promise<T>;
      compensation: (error: Error, result?: T) => Promise<void>;
    }>,
    context?: CompensatingContext,
  ): Promise<T[]> {
    const operationId = context?.operationId || `saga-${Date.now()}`;
    const results: T[] = [];
    const executedCompensations: Array<() => Promise<void>> = [];

    this.logger.log(`Starting saga: ${operationId} with ${operations.length} steps`);

    try {
      for (let i = 0; i < operations.length; i++) {
        const operation = operations[i];
        this.logger.log(`Executing step ${i + 1}/${operations.length} for: ${operationId}`);

        try {
          const result = await operation.fn();
          results.push(result);

          // Store compensation for rollback
          executedCompensations.push(() =>
            operation.compensation(new Error('Saga rollback'), result),
          );
        } catch (error) {
          this.logger.error(
            `Step ${i + 1} failed for: ${operationId}. Error: ${(error as Error).message}`,
          );

          // Execute compensations in reverse order
          await this.executeRollback(executedCompensations, operationId);

          throw error;
        }
      }

      this.logger.log(`Saga succeeded: ${operationId}`);
      return results;
    } catch (error) {
      this.logger.error(`Saga failed: ${operationId}`);
      throw error;
    }
  }

  /**
   * Execute rollback by running compensations in reverse order
   */
  private async executeRollback(
    compensations: Array<() => Promise<void>>,
    operationId: string,
  ): Promise<void> {
    this.logger.log(`Starting rollback for: ${operationId}`);

    // Execute compensations in reverse order
    for (let i = compensations.length - 1; i >= 0; i--) {
      const compensation = compensations[i];
      this.logger.log(
        `Executing compensation ${compensations.length - i}/${compensations.length} for: ${operationId}`,
      );

      try {
        await compensation();
        this.logger.log(
          `Compensation ${compensations.length - i} succeeded for: ${operationId}`,
        );
      } catch (error) {
        this.logger.error(
          `Compensation ${compensations.length - i} failed for: ${operationId}. Error: ${(error as Error).message}`,
        );
        // Continue with next compensation even if one fails
      }
    }

    this.logger.log(`Rollback completed for: ${operationId}`);
  }

  /**
   * Log compensating action for manual investigation
   */
  async logForManualInvestigation(
    operationId: string,
    error: Error,
    context?: CompensatingContext,
  ): Promise<void> {
    this.logger.error(
      `Manual investigation required for operation: ${operationId}. Error: ${error.message}`,
    );

    // In a real implementation, this could store in a database for later review
    // For now, we'll just log it
    this.logger.error(
      `Context: ${JSON.stringify(context || {})}`,
    );
  }
}
