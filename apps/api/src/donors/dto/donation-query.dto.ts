import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { DonationMethod } from '../../common/enums/donor.enum';

export class DonationQueryDto {
  @ApiPropertyOptional({ example: 'uuid-da-organizacao' })
  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @ApiPropertyOptional({ example: 'uuid-do-doador' })
  @IsUUID()
  @IsOptional()
  donorId?: string;

  @ApiPropertyOptional({ example: 'uuid-do-projeto' })
  @IsUUID()
  @IsOptional()
  projectId?: string;

  @ApiPropertyOptional({ enum: DonationMethod })
  @IsEnum(DonationMethod)
  @IsOptional()
  method?: DonationMethod;

  @ApiPropertyOptional({ example: '2026-01-01', description: 'Data início (YYYY-MM-DD)' })
  @IsDateString()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'Data fim (YYYY-MM-DD)' })
  @IsDateString()
  @IsOptional()
  dateTo?: string;

  @ApiPropertyOptional({ default: 1 })
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ default: 20, maximum: 100 })
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number = 20;
}
