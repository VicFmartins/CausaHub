import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateOrganizationDto {
  @ApiProperty({ example: 'Instituto CausaHub' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({ example: '12345678000199' })
  @IsString()
  @IsOptional()
  @Matches(/^\d{14}$/, {
    message: 'cnpj must contain exactly 14 digits',
  })
  cnpj?: string;

  @ApiPropertyOptional({ example: 'contato@causahub.org' })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ example: '(11) 99999-9999' })
  @IsString()
  @IsOptional()
  @MaxLength(30)
  phone?: string;

  @ApiPropertyOptional({ example: 'ONG focada em educacao comunitaria' })
  @IsString()
  @IsOptional()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ example: 'https://cdn.causahub.org/logo.png' })
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @IsOptional()
  logoUrl?: string;
}
