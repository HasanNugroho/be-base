import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../services/redis/redis.service';

export enum CircuitState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN',
}

export interface CircuitBreakerOptions {
  failureThreshold?: number;
  successThreshold?: number;
  timeoutMs?: number;
  monitoringWindowMs?: number;
}

export interface CircuitBreakerState {
  state: CircuitState;
  failureCount: number;
  successCount: number;
  lastFailureTime?: number;
  lastSuccessTime?: number;
  openedAt?: number;
}

@Injectable()
export class CircuitBreakerService {
  private readonly logger = new Logger(CircuitBreakerService.name);
  private readonly circuitBreakerEnabled: boolean;
  private readonly defaultFailureThreshold: number;
  private readonly defaultSuccessThreshold: number;
  private readonly defaultTimeoutMs: number;
  private readonly defaultMonitoringWindowMs: number;
  private readonly redisKeyPrefix = 'circuit-breaker:';

  constructor(
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
  ) {
    this.circuitBreakerEnabled =
      this.configService.get<boolean>('CIRCUIT_BREAKER_ENABLED') ?? true;
    this.defaultFailureThreshold =
      this.configService.get<number>('CIRCUIT_BREAKER_FAILURE_THRESHOLD') ?? 5;
    this.defaultSuccessThreshold =
      this.configService.get<number>('CIRCUIT_BREAKER_SUCCESS_THRESHOLD') ?? 3;
    this.defaultTimeoutMs =
      this.configService.get<number>('CIRCUIT_BREAKER_TIMEOUT_MS') ?? 60000; // 1 minute
    this.defaultMonitoringWindowMs = 60000; // 1 minute
  }

  /**
   * Execute a function with circuit breaker protection
   * @param fn - Function to execute
   * @param key - Circuit breaker key (unique identifier for the circuit)
   * @param options - Circuit breaker configuration options
   * @returns Result of the function
   * @throws Error if circuit is OPEN
   */
  async execute<T>(
    fn: () => Promise<T>,
    key: string,
    options?: CircuitBreakerOptions,
  ): Promise<T> {
    if (!this.circuitBreakerEnabled) {
      return fn();
    }

    const state = await this.getState(key);

    // If circuit is OPEN, check if timeout has passed
    if (state.state === CircuitState.OPEN) {
      const timeoutMs = options?.timeoutMs ?? this.defaultTimeoutMs;
      const now = Date.now();

      if (state.openedAt && now - state.openedAt < timeoutMs) {
        this.logger.warn(
          `Circuit breaker OPEN for key: ${key}. Rejecting request.`,
        );
        throw new Error(
          `Circuit breaker OPEN for ${key}. Service unavailable.`,
        );
      }

      // Timeout has passed, transition to HALF_OPEN
      await this.setState(key, {
        ...state,
        state: CircuitState.HALF_OPEN,
        successCount: 0,
      });
      this.logger.log(
        `Circuit breaker transitioning to HALF_OPEN for key: ${key}`,
      );
    }

    try {
      const result = await fn();
      await this.recordSuccess(key, options);
      return result;
    } catch (error) {
      await this.recordFailure(key, options);
      throw error;
    }
  }

  /**
   * Record a successful execution
   */
  async recordSuccess(key: string, options?: CircuitBreakerOptions): Promise<void> {
    const state = await this.getState(key);
    const successThreshold =
      options?.successThreshold ?? this.defaultSuccessThreshold;

    const newState: CircuitBreakerState = {
      ...state,
      successCount: state.successCount + 1,
      lastSuccessTime: Date.now(),
    };

    // If in HALF_OPEN and success threshold reached, close the circuit
    if (
      state.state === CircuitState.HALF_OPEN &&
      newState.successCount >= successThreshold
    ) {
      newState.state = CircuitState.CLOSED;
      newState.failureCount = 0;
      newState.successCount = 0;
      newState.openedAt = undefined;
      this.logger.log(`Circuit breaker CLOSED for key: ${key}`);
    }

    await this.setState(key, newState);
  }

  /**
   * Record a failed execution
   */
  async recordFailure(key: string, options?: CircuitBreakerOptions): Promise<void> {
    const state = await this.getState(key);
    const failureThreshold =
      options?.failureThreshold ?? this.defaultFailureThreshold;
    const monitoringWindowMs =
      options?.monitoringWindowMs ?? this.defaultMonitoringWindowMs;

    const now = Date.now();

    // Reset failure count if outside monitoring window
    let failureCount = state.failureCount + 1;
    if (
      state.lastFailureTime &&
      now - state.lastFailureTime > monitoringWindowMs
    ) {
      failureCount = 1;
    }

    const newState: CircuitBreakerState = {
      ...state,
      failureCount,
      lastFailureTime: now,
      successCount: 0,
    };

    // If failure threshold reached, open the circuit
    if (failureCount >= failureThreshold) {
      newState.state = CircuitState.OPEN;
      newState.openedAt = now;
      this.logger.error(
        `Circuit breaker OPEN for key: ${key} (failures: ${failureCount})`,
      );
    }

    await this.setState(key, newState);
  }

  /**
   * Get current circuit breaker state
   */
  async getState(key: string): Promise<CircuitBreakerState> {
    const redisKey = this.getRedisKey(key);
    const data = await this.redisService.get(redisKey);

    if (!data) {
      // Return default CLOSED state
      return {
        state: CircuitState.CLOSED,
        failureCount: 0,
        successCount: 0,
      };
    }

    try {
      return data as CircuitBreakerState;
    } catch (error) {
      this.logger.error(
        `Failed to parse circuit breaker state for key: ${key}`,
        error,
      );
      return {
        state: CircuitState.CLOSED,
        failureCount: 0,
        successCount: 0,
      };
    }
  }

  /**
   * Set circuit breaker state
   */
  async setState(key: string, state: CircuitBreakerState): Promise<void> {
    const redisKey = this.getRedisKey(key);
    const ttl = 3600; // 1 hour TTL for state
    await this.redisService.set(redisKey, JSON.stringify(state), ttl);
  }

  /**
   * Reset circuit breaker to CLOSED state
   */
  async reset(key: string): Promise<void> {
    const redisKey = this.getRedisKey(key);
    await this.redisService.del(redisKey);
    this.logger.log(`Circuit breaker reset for key: ${key}`);
  }

  /**
   * Check if circuit breaker is enabled
   */
  isEnabled(): boolean {
    return this.circuitBreakerEnabled;
  }

  /**
   * Get Redis key for circuit breaker state
   */
  private getRedisKey(key: string): string {
    return `${this.redisKeyPrefix}${key}`;
  }
}
