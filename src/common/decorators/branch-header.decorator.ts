import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Extracts the X-BRANCH header value from the request.
 * Returns undefined if the header is not present.
 *
 * Usage:
 *   @Get('prices')
 *   async findAll(@BranchHeader() branchId: string | undefined) { ... }
 */
export const BranchHeader = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | undefined => {
    const request = ctx.switchToHttp().getRequest();
    const branchId = request.headers['x-branch'] as string | undefined;
    return branchId || undefined;
  },
);
