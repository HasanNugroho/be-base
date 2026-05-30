import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    HttpStatus,
    Logger,
} from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { FastifyRequest, FastifyReply } from 'fastify';
import { AppException } from '../exceptions/app.exception';
import { ValidationException } from '../exceptions/validation.exception';
import { ApiErrorResponse } from '../interfaces/response.interface';
import { sendTelegramNotification, getTelegramConfig, ErrorPayload } from '../notifications/telegram';

// ---------------------------------------------------------------------------
// Constraint → Bahasa Indonesia translator
// ---------------------------------------------------------------------------

function extractFirstNumber(str: string): string {
    const match = str.match(/\d+/);
    return match ? match[0] : '0';
}

function translateConstraint(
    constraintKey: string,
    field: string,
    constraintValue: string,
): string | null {
    if (constraintKey === 'isOptional') return null;

    const num = extractFirstNumber(constraintValue);

    const map: Record<string, string> = {
        isDefined: `${field} harus diisi`,
        isNotEmpty: `${field} tidak boleh kosong`,
        isEmpty: `${field} harus kosong`,
        isString: `${field} harus berupa teks`,
        isNumber: `${field} harus berupa angka`,
        isInt: `${field} harus berupa bilangan bulat`,
        isBoolean: `${field} harus berupa boolean`,
        isArray: `${field} harus berupa array`,
        isObject: `${field} harus berupa objek`,
        isEnum: `${field} nilai tidak valid`,
        isEmail: `${field} tidak valid, gunakan format email yang benar`,
        isPhoneNumber: `${field} tidak valid, gunakan format nomor HP yang benar`,
        isMobilePhone: `${field} tidak valid, gunakan format nomor HP yang benar`,
        matches: `${field} format tidak valid`,
        minLength: `${field} minimal ${num} karakter`,
        maxLength: `${field} maksimal ${num} karakter`,
        length: `${field} panjang tidak valid`,
        min: `${field} nilai minimal ${num}`,
        max: `${field} nilai maksimal ${num}`,
        isPositive: `${field} harus bernilai positif`,
        isNegative: `${field} harus bernilai negatif`,
        isIn: `${field} nilai tidak valid`,
        isNotIn: `${field} nilai tidak diperbolehkan`,
        equals: `${field} nilai tidak sesuai`,
        notEquals: `${field} nilai tidak diperbolehkan`,
        contains: `${field} tidak valid`,
        notContains: `${field} tidak valid`,
        isUUID: `${field} format ID tidak valid`,
        isMongoId: `${field} format ID tidak valid`,
        isDate: `${field} format tanggal tidak valid`,
        isDateString: `${field} format tanggal tidak valid`,
        isISO8601: `${field} format tanggal ISO tidak valid`,
        isUrl: `${field} format URL tidak valid`,
        isIP: `${field} format IP tidak valid`,
        isPort: `${field} format port tidak valid`,
        isJSON: `${field} format JSON tidak valid`,
        isJWT: `${field} format JWT tidak valid`,
        isBase64: `${field} format base64 tidak valid`,
        isHexColor: `${field} format warna hex tidak valid`,
        isHexadecimal: `${field} format heksadesimal tidak valid`,
        isNumberString: `${field} harus berupa angka dalam teks`,
        isAlpha: `${field} hanya boleh berisi huruf`,
        isAlphanumeric: `${field} hanya boleh berisi huruf dan angka`,
        isLowercase: `${field} harus berupa huruf kecil`,
        isUppercase: `${field} harus berupa huruf besar`,
        isDecimal: `${field} harus berupa desimal`,
        isDivisibleBy: `${field} tidak valid`,
        isPostalCode: `${field} format kode pos tidak valid`,
        isCreditCard: `${field} format kartu kredit tidak valid`,
        isCurrency: `${field} format mata uang tidak valid`,
        isLatitude: `${field} format koordinat tidak valid`,
        isLongitude: `${field} format koordinat tidak valid`,
        isLatLong: `${field} format koordinat tidak valid`,
        arrayNotEmpty: `${field} tidak boleh kosong`,
        arrayMinSize: `${field} minimal ${num} item`,
        arrayMaxSize: `${field} maksimal ${num} item`,
        arrayUnique: `${field} tidak boleh ada duplikat`,
    };

    return map[constraintKey] ?? `${field} tidak valid`;
}

function formatValidationErrors(errors: ValidationError[], parentField = ''): string[] {
    const parts: string[] = [];

    for (const error of errors) {
        const field = parentField ? `${parentField}.${error.property}` : error.property;

        if (error.constraints) {
            const messages: string[] = [];
            for (const [key, value] of Object.entries(error.constraints)) {
                const translated = translateConstraint(key, field, value);
                if (translated) messages.push(translated);
            }
            if (messages.length > 0) {
                parts.push(messages.join(', '));
            }
        }

        if (error.children && error.children.length > 0) {
            parts.push(...formatValidationErrors(error.children, field));
        }
    }

    return parts;
}

// ---------------------------------------------------------------------------
// HTTP status → GENERAL error code mapper
// ---------------------------------------------------------------------------

function mapHttpStatusToError(status: number): { code: string; message: string } {
    switch (status) {
        case HttpStatus.BAD_REQUEST:
            return { code: '009006', message: 'Permintaan tidak valid' };
        case HttpStatus.UNAUTHORIZED:
            return { code: '001010', message: 'Anda tidak memiliki akses' };
        case HttpStatus.FORBIDDEN:
            return { code: '009004', message: 'Anda tidak memiliki izin untuk melakukan tindakan ini' };
        case HttpStatus.NOT_FOUND:
            return { code: '009003', message: 'Data tidak ditemukan' };
        case HttpStatus.CONFLICT:
            return { code: '009005', message: 'Data sudah ada atau terjadi konflik' };
        case HttpStatus.UNPROCESSABLE_ENTITY:
            return { code: '009001', message: 'Input tidak valid' };
        case HttpStatus.INTERNAL_SERVER_ERROR:
            return { code: '009002', message: 'Terjadi kesalahan pada server' };
        default:
            return { code: '009002', message: 'Terjadi kesalahan pada server' };
    }
}

// ---------------------------------------------------------------------------
// Filter
// ---------------------------------------------------------------------------

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(HttpExceptionFilter.name);

    catch(exception: unknown, host: ArgumentsHost): void {
        const ctx = host.switchToHttp();
        const request = ctx.getRequest<FastifyRequest>();
        const response = ctx.getResponse<FastifyReply>();

        // -----------------------------------------------------------------------
        // Logging
        // -----------------------------------------------------------------------

        const requestInfo = {
            method: request.method,
            url: request.originalUrl || request.url,
            ip: request.ip,
            userAgent: request.headers['user-agent'],
            body: request.body,
            params: request.params,
            query: request.query,
        };

        let telegramPayload: ErrorPayload | null = null;

        if (exception instanceof HttpException) {
            this.logger.error({
                message: 'HTTP Exception',
                status: exception.getStatus(),
                exception: exception.message,
                response: exception.getResponse(),
                stack: exception.stack,
                request: requestInfo,
            });

            // Prepare Telegram notification for 5xx errors
            if (exception.getStatus() >= 500) {
                telegramPayload = {
                    message: exception.message,
                    severity: 'error',
                    endpoint: request.originalUrl || request.url,
                    method: request.method,
                    statusCode: exception.getStatus(),
                    stack: exception.stack,
                    timestamp: new Date().toISOString(),
                    meta: requestInfo,
                };
            }
        } else if (exception instanceof Error) {
            this.logger.error({
                message: 'Unhandled Error',
                exception: exception.message,
                stack: exception.stack,
                request: requestInfo,
            });

            // Critical error - unhandled exception
            telegramPayload = {
                message: exception.message,
                severity: 'critical',
                endpoint: request.originalUrl || request.url,
                method: request.method,
                statusCode: 500,
                stack: exception.stack,
                timestamp: new Date().toISOString(),
                meta: requestInfo,
            };
        } else {
            this.logger.error({
                message: 'Unknown Exception',
                exception,
                request: requestInfo,
            });

            // Critical error - unknown exception type
            telegramPayload = {
                message: 'Unknown exception type',
                severity: 'critical',
                endpoint: request.originalUrl || request.url,
                method: request.method,
                statusCode: 500,
                timestamp: new Date().toISOString(),
                meta: requestInfo,
            };
        }

        let httpStatus: number;
        let code: string;
        let message: string | string[];

        if (exception instanceof AppException) {
            httpStatus = exception.getStatus();
            code = exception.errorCode;
            message = exception.errorMessage;
        } else if (exception instanceof ValidationException) {
            httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;
            code = '009001';
            const validationMessages = formatValidationErrors(exception.validationErrors);
            message = validationMessages.length > 0 ? validationMessages : ['Input tidak valid'];
        } else if (exception instanceof HttpException) {
            httpStatus = exception.getStatus();
            const exceptionResponse = exception.getResponse();

            if (
                httpStatus === HttpStatus.BAD_REQUEST &&
                typeof exceptionResponse === 'object' &&
                exceptionResponse !== null &&
                'message' in exceptionResponse
            ) {
                const responseMessage = (exceptionResponse as any).message;

                if (Array.isArray(responseMessage) && responseMessage.length > 0) {
                    code = '009001';
                    message = responseMessage;
                } else if (typeof responseMessage === 'string') {
                    if (
                        responseMessage.includes('JSON') ||
                        responseMessage.includes('parse') ||
                        responseMessage.includes('Unexpected token')
                    ) {
                        code = '009001';
                        message = 'Format JSON tidak valid. Periksa kembali data yang dikirim';
                    } else {
                        ({ code, message } = mapHttpStatusToError(httpStatus));
                    }
                } else {
                    ({ code, message } = mapHttpStatusToError(httpStatus));
                }
            } else {
                ({ code, message } = mapHttpStatusToError(httpStatus));
            }
        } else {
            httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;
            code = '009002';
            message = 'Terjadi kesalahan pada server';
        }

        const body: ApiErrorResponse = {
            success: false,
            error: { code, message },
            meta: { timestamp: new Date().toISOString() },
        };

        // Send Telegram notification for critical/error cases (fire-and-forget)
        if (telegramPayload) {
            const telegramConfig = getTelegramConfig();
            if (telegramConfig) {
                // Don't await - let it run async so response isn't delayed
                sendTelegramNotification(telegramPayload, telegramConfig).catch((err) => {
                    this.logger.error('Failed to send Telegram notification', err);
                });
            }
        }

        response.status(httpStatus).send(body);
    }
}