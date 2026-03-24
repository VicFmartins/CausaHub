import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { DonorType } from '../../common/enums/donor.enum';
import { DonorAddress } from '../../entities/donor.entity';

export class CreateDonorDto {
  @ApiProperty({ example: 'João da Silva' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({ example: 'joao@email.com' })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ example: '(11) 99999-9999' })
  @IsString()
  @IsOptional()
  @MaxLength(30)
  phone?: string;

  @ApiPropertyOptional({ example: '12345678901', description: 'CPF ou CNPJ (somente números)' })
  @IsString()
  @IsOptional()
  @MaxLength(18)
  document?: string;

  @ApiPropertyOptional({ enum: DonorType, default: DonorType.PERSON })
  @IsEnum(DonorType)
  @IsOptional()
  type?: DonorType;

  @ApiPropertyOptional({
    example: { street: 'Rua das Flores', number: '123', city: 'São Paulo', state: 'SP', zipCode: '01310100' },
  })
  @IsObject()
  @IsOptional()
  address?: DonorAddress;

  @ApiPropertyOptional({ example: 'Doador frequente desde 2022' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({ example: ['recorrente', 'parceiro'] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @ApiProperty({ example: 'uuid-da-organizacao' })
  @IsUUID()
  @IsNotEmpty()
  organizationId: string;
}
