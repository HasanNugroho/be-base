import { ApiProperty } from '@nestjs/swagger';

export interface ApiMeta {
    message?: string;
    timestamp: string;
    pagination?: PaginationMeta;
}

export interface ApiResponse<T> {
    success: true;
    data: T;
    meta: ApiMeta;
}

export interface ApiErrorResponse {
    success: false;
    error: {
        code: string;
        message: string | string[];
    };
    meta: {
        timestamp: string;
    };
}

export class PaginationMeta {
    @ApiProperty({ type: Number, example: 1 })
    page: number;

    @ApiProperty({ type: Number, example: 10 })
    limit: number;

    @ApiProperty({ type: Number, example: 100 })
    total: number;

    @ApiProperty({ type: Number, example: 10 })
    totalPages: number;
}