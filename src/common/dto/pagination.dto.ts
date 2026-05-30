// ********** IMPORT LIBRARIES **********
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsInt, Min, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class PaginationDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  @ApiPropertyOptional({ required: false, default: 1 })
  page?: number = 1;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  @ApiPropertyOptional({ required: false, default: 10 })
  limit?: number = 10;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ required: false, default: '' })
  search?: string = '';

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ required: false })
  sort?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ required: false, enum: ['asc', 'desc'] })
  order?: 'asc' | 'desc';
}