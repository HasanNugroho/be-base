import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface RetryOptions {
  retryableStatusCodes?: number[];
  nonRetryableStatusCodes?: number[];
  baseDelayMs?: number;
  maxAttempts?: number;
  exponentialFactor?: number;
}

export interface RetryContext {
  attempt: number;
  lastError?: Error;
  delayMs?: number;
}

@Injectable()
export class RetryService {
  private readonly logger = new Logger(RetryService.name);
  private readonly defaultRetryableStatusCodes: number[];
  private readonly defaultNonRetryableStatusCodes: number[];
  private readonly defaultBaseDelayMs: number;
  private readonly defaultMaxAttempts: number;
  private readonly defaultExponentialFactor: number;
  private readonly retryEnabled: boolean;

  constructor(private readonly configService: ConfigService) {
    this.retryEnabled = this.configService.get<boolean>('RETRY_ENABLED') ?? true;
    this.defaultRetryableStatusCodes = [500, 502, 503, 504];
    this.defaultNonRetryableStatusCodes = [400, 401, 403, 404, 422];
    this.defaultBaseDelayMs = 1000; // 1 second
    this.defaultMaxAttempts = 3;
    this.defaultExponentialFactor = 2;
  }

  /**
   * Execute a function with retry logic using exponential backoff
   * @param fn - Function to execute
   * @param options - Retry configuration options
   * @returns Result of the function
   */
  async executeWithRetry<T>(
    fn: () => Promise<T>,
    options?: RetryOptions,
  ): Promise<T> {
    if (!this.retryEnabled) {
      return fn();
    }

    const retryableStatusCodes =
      options?.retryableStatusCodes ?? this.defaultRetryableStatusCodes;
    const nonRetryableStatusCodes =
      options?.nonRetryableStatusCodes ?? this.defaultNonRetryableStatusCodes;
    const baseDelayMs = options?.baseDelayMs ?? this.defaultBaseDelayMs;
    const maxAttempts = options?.maxAttempts ?? this.defaultMaxAttempts;
    const exponentialFactor =
      options?.exponentialFactor ?? this.defaultExponentialFactor;

    let attempt = 1;
    let lastError: Error = new Error('Unknown error');

    while (attempt <= maxAttempts) {
      try {
        return await fn();
      } catch (error) {
        lastError = error as Error;

        // Check if error should be retried
        const shouldRetry = this.shouldRetry(
          error,
          retryableStatusCodes,
          nonRetryableStatusCodes,
        );

        if (!shouldRetry || attempt >= maxAttempts) {
          this.logger.error(
            `Retry failed after ${attempt} attempt(s): ${lastError.message}`,
          );
          throw lastError;
        }

        // Calculate delay with exponential backoff
        const delayMs = baseDelayMs * Math.pow(exponentialFactor, attempt - 1);
        this.logger.warn(
          `Retrying after ${delayMs}ms (attempt ${attempt}/${maxAttempts}): ${lastError.message}`,
        );

        await this.sleep(delayMs);
        attempt++;
      }
    }

    throw lastError;
  }

  /**
   * Determine if an error should be retried based on status code
   */
  private shouldRetry(
    error: Error,
    retryableStatusCodes: number[],
    nonRetryableStatusCodes: number[],
  ): boolean {
    // Check for Axios error with status code
    if ('response' in error && (error as any).response?.status) {
      const statusCode = (error as any).response.status;

      // Non-retryable status codes take precedence
      if (nonRetryableStatusCodes.includes(statusCode)) {
        return false;
      }

      // Retryable status codes
      if (retryableStatusCodes.includes(statusCode)) {
        return true;
      }
    }

    // Check for network errors (no response)
    if ('code' in error) {
      const errorCode = (error as any).code;
      // Common network error codes
      if (
        errorCode === 'ECONNRESET' ||
        errorCode === 'ETIMEDOUT' ||
        errorCode === 'ECONNREFUSED' ||
        errorCode === 'ENOTFOUND'
      ) {
        return true;
      }
    }

    return false;
  }

  /**
   * Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Check if retry is enabled
   */
  isEnabled(): boolean {
    return this.retryEnabled;
  }
}
