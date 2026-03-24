import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional } from 'class-validator';
import { OrgRole } from '../../common/enums/role.enum';

export class InviteOrganizationMemberDto {
  @ApiProperty({ example: 'membro@ong.org' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ enum: OrgRole, default: OrgRole.MEMBER })
  @IsEnum(OrgRole)
  @IsOptional()
  role?: OrgRole = OrgRole.MEMBER;
}
