// dto/branch-param.dto.ts
import { IsUUID } from 'class-validator';

export class UUIDDto {
    @IsUUID('4', { message: 'id harus berupa UUID yang valid' })
    id: string;
}