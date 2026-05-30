import { HttpException, HttpStatus } from '@nestjs/common';

export interface ErrorEntry {
    code: string;
    message: string;
}

export class AppException extends HttpException {
    public readonly errorCode: string;
    public readonly errorMessage: string;

    constructor(
        entry: ErrorEntry,
        overrideMessage?: string,
        status: HttpStatus = HttpStatus.BAD_REQUEST,
    ) {
        const message = overrideMessage ?? entry.message;
        super({ code: entry.code, message }, status);
        this.errorCode = entry.code;
        this.errorMessage = message;
    }
}
