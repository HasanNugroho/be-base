import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  ConflictException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import {
  IdempotencyService,
  IdempotencyOperationType,
} from '../services/idempotency.service';
import { IDEMPOTENCY_KEY_METADATA } from '../decorators/idempotent.decorator';

export interface IdempotencyRequest extends Request {
  idempotencyContext?: {
    key?: string;
    operationType: IdempotencyOperationType;
    shouldStore: boolean;
  };
}

@Injectable()
export class IdempotencyGuard implements CanActivate {
  private readonly logger = new Logger(IdempotencyGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const operationType = this.reflector.get<IdempotencyOperationType>(
      IDEMPOTENCY_KEY_METADATA,
      context.getHandler(),
    );

    // If no idempotency decorator, allow request through
    if (!operationType) {
      return true;
    }

    const request = context.switchToHttp().getRequest<IdempotencyRequest>();
    const idempotencyKey = this.extractIdempotencyKey(request);

    // Store context for later use by interceptor
    request.idempotencyContext = {
      key: idempotencyKey,
      operationType,
      shouldStore: false, // Will be set to true if request proceeds
    };

    // If no key provided, allow but don't store
    if (!idempotencyKey) {
      return true;
    }

    // Check for duplicate
    const checkResult = await this.idempotencyService.checkAndReplay(
      idempotencyKey,
      operationType,
    );

    if (!checkResult.shouldProcess) {
      // Request is currently being processed
      if (checkResult.isProcessing) {
        this.logger.warn(`Concurrent request blocked: ${operationType}:${idempotencyKey}`);
        throw new ConflictException(
          `Request is already being processed. Please wait and retry with the same idempotency key.`,
        );
      }

      // Return cached response
      if (checkResult.cachedResponse) {
        this.logger.log(`Returning cached response: ${operationType}:${idempotencyKey}`);

        // Store response on request for interceptor to pick up
        (request as any).idempotencyCachedResponse = checkResult.cachedResponse;

        // Mark as replay so controller doesn't execute
        (request as any).idempotencyReplay = true;

        // Allow through - interceptor will handle returning cached response
        return true;
      }
    }

    // Mark as processing to prevent concurrent duplicates
    const marked = await this.idempotencyService.markProcessing(
      idempotencyKey,
      operationType,
      this.extractUserId(request),
    );

    if (!marked) {
      this.logger.warn(`Failed to mark processing (concurrent request): ${operationType}:${idempotencyKey}`);
      throw new ConflictException(
        `Request is already being processed. Please wait and retry with the same idempotency key.`,
      );
    }

    // Mark that we should store the response after successful execution
    request.idempotencyContext.shouldStore = true;

    return true;
  }

  private extractIdempotencyKey(request: Request): string | undefined {
    // Check header (case-insensitive)
    const key =
      request.headers['idempotency-key'] ||
      request.headers['Idempotency-Key'] ||
      request.headers['IDEMPOTENCY-KEY'];

    if (typeof key === 'string') {
      return key.trim();
    }

    if (Array.isArray(key) && key.length > 0) {
      return key[0].trim();
    }

    return undefined;
  }

  private extractUserId(request: Request): string | undefined {
    // Extract from JWT token (req.user is set by JwtAuthGuard)
    const user = (request as any).user;
    return user?.sub;
  }
}
