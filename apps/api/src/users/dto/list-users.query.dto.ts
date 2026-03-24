import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class ListUsersQueryDto {
  @ApiPropertyOptional({ example: 'uuid-da-organizacao' })
  @IsUUID()
  @IsOptional()
  organizationId?: string;
}
