import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { OrgRole } from '../../common/enums/role.enum';

export class AddOrganizationMemberDto {
  @ApiProperty({ example: 'uuid-do-usuario' })
  @IsUUID()
  userId: string;

  @ApiPropertyOptional({ enum: OrgRole, default: OrgRole.MEMBER })
  @IsEnum(OrgRole)
  @IsOptional()
  role?: OrgRole = OrgRole.MEMBER;
}
