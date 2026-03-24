import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'Maria Silva' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'maria@ong.org' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'senha_forte_123', minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;
}
