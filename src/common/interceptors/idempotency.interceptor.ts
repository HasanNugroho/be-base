import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap, switchMap } from 'rxjs/operators';
import { Request } from 'express';
import { IdempotencyService, IdempotencyOperationType } from '../services/idempotency.service';

interface IdempotencyRequest extends Request {
  idempotencyContext?: {
    key?: string;
    operationType: IdempotencyOperationType;
    shouldStore: boolean;
  };
  idempotencyCachedResponse?: any;
  idempotencyReplay?: boolean;
}

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly logger = new Logger(IdempotencyInterceptor.name);

  constructor(private readonly idempotencyService: IdempotencyService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<IdempotencyRequest>();
    const idempotencyContext = request.idempotencyContext;

    // If this is a replay request with cached response, return it immediately
    if (request.idempotencyReplay && request.idempotencyCachedResponse) {
      this.logger.debug('Returning cached idempotency response');
      return of(request.idempotencyCachedResponse);
    }

    // If no idempotency context or no key, just proceed normally
    if (!idempotencyContext?.key) {
      return next.handle();
    }

    const { key, operationType, shouldStore } = idempotencyContext;

    // Proceed with the request
    return next.handle().pipe(
      tap(async (response) => {
        // Only store successful responses (2xx status codes implied by lack of exception)
        if (shouldStore) {
          try {
            await this.idempotencyService.store({
              key,
              operationType,
              userId: this.extractUserId(request),
              resourceId: this.extractResourceId(response),
              requestHash: this.computeRequestHash(request),
              response,
            });
          } catch (error) {
            this.logger.error('Failed to store idempotency response:', error);
            // Don't throw - idempotency storage failure shouldn't break the operation
          }
        }
      }),
      switchMap((response) => {
        // If the guard marked this as a replay with cached response, use that
        if (request.idempotencyCachedResponse) {
          return of(request.idempotencyCachedResponse);
        }
        return of(response);
      }),
    );
  }

  private extractUserId(request: Request): string | undefined {
    const user = (request as any).user;
    return user?.sub;
  }

  private extractResourceId(response: any): string | undefined {
    // Try to extract the resource ID from common response patterns
    if (!response) return undefined;

    // If response has id, topupId, orderId, paymentId, etc.
    return (
      response.id ||
      response.topupId ||
      response.orderId ||
      response.paymentId ||
      response.payoutId ||
      response.data?.id ||
      undefined
    );
  }

  private computeRequestHash(request: Request): string | undefined {
    // Compute hash of request body for verification
    if (!request.body || Object.keys(request.body).length === 0) {
      return undefined;
    }

    return this.idempotencyService.computeRequestHash(request.body);
  }
}
