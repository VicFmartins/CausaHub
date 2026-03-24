import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { DonorType } from '../../common/enums/donor.enum';

export class DonorQueryDto {
  @ApiPropertyOptional({ description: 'Busca por nome ou e-mail (parcial)' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ enum: DonorType })
  @IsEnum(DonorType)
  @IsOptional()
  type?: DonorType;

  @ApiPropertyOptional({ example: 'uuid-da-organizacao' })
  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @ApiPropertyOptional({ example: ['recorrente'] })
  @IsString()
  @IsOptional()
  tag?: string;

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
