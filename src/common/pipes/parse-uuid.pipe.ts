import { PipeTransform, Injectable, HttpStatus } from '@nestjs/common';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { UUIDDto } from '../dto/shared.dto';
import { AppException } from '../exceptions/app.exception';
import ERROR_CODES from '../constants/error-codes.json';

@Injectable()
export class ParseBranchUUIDPipe implements PipeTransform {
    async transform(value: string): Promise<string> {
        const obj = plainToInstance(UUIDDto, { id: value });
        const errors = await validate(obj);

        if (errors.length > 0) {
            const constraints = errors[0].constraints;
            const message = constraints ? Object.values(constraints)[0] : 'Validasi gagal';
            throw new AppException(ERROR_CODES.GENERAL.VALIDATION_ERROR, message, HttpStatus.BAD_REQUEST);
        }

        return value;
    }
}