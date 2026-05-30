import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { IdempotencyOperationType } from '../services/idempotency.service';

export const IDEMPOTENCY_KEY_METADATA = 'idempotency_key_metadata';

/**
 * Decorator to mark an endpoint as idempotent.
 * Automatically handles duplicate request detection and replay of cached responses.
 *
 * @param operationType - The type of operation for namespacing idempotency keys
 *
 * @example
 * ```typescript
 * @Idempotent('ORDER_CREATE')
 * @Post()
 * async createOrder(@Body() dto: CreateOrderDto) { ... }
 * ```
 */
export const Idempotent = (operationType: IdempotencyOperationType) => {
  return applyDecorators(
    SetMetadata(IDEMPOTENCY_KEY_METADATA, operationType),
    ApiHeader({
      name: 'Idempotency-Key',
      description: `Unique key to prevent duplicate ${operationType} operations. Use a UUID v4. Same key + same operation = same response.`,
      required: false,
      example: '550e8400-e29b-41d4-a716-446655440000',
    }),
  );
};
