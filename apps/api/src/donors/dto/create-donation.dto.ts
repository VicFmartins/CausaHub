import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
} from 'class-validator';
import { DonationMethod } from '../../common/enums/donor.enum';

export class CreateDonationDto {
  @ApiProperty({ example: 'uuid-do-doador' })
  @IsUUID()
  @IsNotEmpty()
  donorId: string;

  @ApiPropertyOptional({ example: 'uuid-do-projeto', description: 'Projeto vinculado (opcional)' })
  @IsUUID()
  @IsOptional()
  projectId?: string;

  @ApiProperty({ example: 'uuid-da-organizacao' })
  @IsUUID()
  @IsNotEmpty()
  organizationId: string;

  @ApiProperty({ example: 1500.00 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount: number;

  @ApiProperty({ example: '2026-03-22' })
  @IsDateString()
  date: string;

  @ApiPropertyOptional({ enum: DonationMethod, default: DonationMethod.PIX })
  @IsEnum(DonationMethod)
  @IsOptional()
  method?: DonationMethod;

  @ApiPropertyOptional({ example: 'Campanha de Natal' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({ example: 'https://storage/recibo-123.pdf' })
  @IsString()
  @IsOptional()
  receiptUrl?: string;
}
