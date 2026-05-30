import { ApiErrorResponse, ApiResponse, PaginationMeta } from '../interfaces/response.interface';

export const buildPaginationMeta = (total: number, page: number, limit: number): PaginationMeta => ({
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
});

export const ok = <T>(data: T, message?: string): ApiResponse<T> => ({
    success: true,
    data,
    meta: {
        message,
        timestamp: new Date().toISOString(),
    },
});

export const paginated = <T>(
    data: T[],
    total: number,
    page: number,
    limit: number,
    message?: string,
): ApiResponse<T[]> => ({
    success: true,
    data,
    meta: {
        message,
        timestamp: new Date().toISOString(),
        pagination: buildPaginationMeta(total, page, limit),
    },
});

export const errorResponse = (code: string, message: string | string[]): ApiErrorResponse => ({
    success: false,
    error: { code, message },
    meta: { timestamp: new Date().toISOString() },
});
