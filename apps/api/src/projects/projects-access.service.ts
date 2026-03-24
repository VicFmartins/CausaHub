import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccessControlService } from '../common/services/access-control.service';
import { OrgRole } from '../common/enums/role.enum';
import { ProjectMemberRole } from '../common/enums/project.enum';
import { ProjectMember } from '../entities/project-member.entity';
import { Project } from '../entities/project.entity';
import { User } from '../entities/user.entity';
import { AddMemberDto } from './dto/add-member.dto';

@Injectable()
export class ProjectsAccessService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepo: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly memberRepo: Repository<ProjectMember>,
    private readonly accessControl: AccessControlService,
  ) {}

  isSuperAdmin(user: User): boolean {
    return this.accessControl.isSuperAdmin(user);
  }

  async assertCanCreateProject(
    user: User,
    organizationId: string,
  ): Promise<void> {
    const membership = await this.accessControl.assertOrganizationAccess(
      user,
      organizationId,
      {
        allowViewer: false,
      },
    );

    if (
      membership &&
      membership.role !== OrgRole.ADMIN &&
      membership.role !== OrgRole.MEMBER
    ) {
      throw new ForbiddenException(
        'You do not have permission to create projects in this organization',
      );
    }
  }

  async assertProjectAccess(projectId: string, user: User): Promise<Project> {
    const project = await this.projectRepo.findOne({
      where: { id: projectId },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    await this.accessControl.assertOrganizationAccess(user, project.organizationId);
    return project;
  }

  async assertCanManageProject(project: Project, user: User): Promise<void> {
    try {
      await this.accessControl.assertOrganizationAccess(user, project.organizationId, {
        requireAdmin: true,
      });
      return;
    } catch {
      const membership = await this.memberRepo.findOne({
        where: { projectId: project.id, userId: user.id },
      });

      if (!membership || membership.role !== ProjectMemberRole.COORDINATOR) {
        throw new ForbiddenException(
          'Only organization admins or project coordinators can perform this action',
        );
      }
    }
  }

  async assertMemberCanBeAdded(
    project: Project,
    dto: AddMemberDto,
  ): Promise<void> {
    await this.accessControl.assertUserBelongsToOrganization(
      dto.userId,
      project.organizationId,
    );
  }

  async getAccessibleOrganizationIds(user: User): Promise<string[]> {
    return this.accessControl.getAccessibleOrganizationIds(user);
  }

  async assertOrganizationAccess(user: User, organizationId: string): Promise<void> {
    await this.accessControl.assertOrganizationAccess(user, organizationId);
  }
}
