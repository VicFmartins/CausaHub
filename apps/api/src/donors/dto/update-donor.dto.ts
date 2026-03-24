import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEmail,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { DonorType } from '../../common/enums/donor.enum';
import { DonorAddress } from '../../entities/donor.entity';

export class UpdateDonorDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(30)
  phone?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(18)
  document?: string;

  @ApiPropertyOptional({ enum: DonorType })
  @IsEnum(DonorType)
  @IsOptional()
  type?: DonorType;

  @ApiPropertyOptional()
  @IsObject()
  @IsOptional()
  address?: DonorAddress;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional()
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];
}
