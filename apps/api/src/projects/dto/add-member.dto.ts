import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { ProjectMemberRole } from '../../common/enums/project.enum';

export class AddMemberDto {
  @ApiProperty({ example: 'uuid-do-usuario' })
  @IsUUID()
  userId: string;

  @ApiPropertyOptional({
    enum: ProjectMemberRole,
    default: ProjectMemberRole.VOLUNTEER,
  })
  @IsEnum(ProjectMemberRole)
  @IsOptional()
  role?: ProjectMemberRole = ProjectMemberRole.VOLUNTEER;
}
