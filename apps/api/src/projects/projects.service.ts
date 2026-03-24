import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProjectMemberRole } from '../common/enums/project.enum';
import { ProjectMember } from '../entities/project-member.entity';
import { Project } from '../entities/project.entity';
import { User } from '../entities/user.entity';
import { AddMemberDto } from './dto/add-member.dto';
import { CreateProjectDto } from './dto/create-project.dto';
import { ProjectQueryDto } from './dto/project-query.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectsAccessService } from './projects-access.service';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepo: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly memberRepo: Repository<ProjectMember>,
    private readonly accessService: ProjectsAccessService,
  ) {}

  async create(dto: CreateProjectDto, user: User): Promise<Project> {
    await this.accessService.assertCanCreateProject(user, dto.organizationId);

    const project = this.projectRepo.create({
      ...dto,
      createdBy: user.id,
    });
    const saved = await this.projectRepo.save(project);

    await this.memberRepo.save(
      this.memberRepo.create({
        projectId: saved.id,
        userId: user.id,
        role: ProjectMemberRole.COORDINATOR,
      }),
    );

    return saved;
  }

  async findAll(
    query: ProjectQueryDto,
    user: User,
  ): Promise<{
    data: Project[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { status, organizationId, search, page = 1, limit = 20 } = query;

    const qb = this.projectRepo
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.members', 'members')
      .where('project.deleted_at IS NULL');

    if (!this.accessService.isSuperAdmin(user)) {
      const organizationIds = await this.accessService.getAccessibleOrganizationIds(user);
      if (organizationIds.length === 0) {
        return { data: [], total: 0, page, limit, totalPages: 0 };
      }

      if (organizationId) {
        await this.accessService.assertOrganizationAccess(user, organizationId);
        qb.andWhere('project.organization_id = :organizationId', {
          organizationId,
        });
      } else {
        qb.andWhere('project.organization_id IN (:...organizationIds)', {
          organizationIds,
        });
      }
    } else if (organizationId) {
      qb.andWhere('project.organization_id = :organizationId', {
        organizationId,
      });
    }

    if (status) {
      qb.andWhere('project.status = :status', { status });
    }

    if (search) {
      qb.andWhere(
        "(LOWER(project.title) LIKE :search OR LOWER(COALESCE(project.description, '')) LIKE :search)",
        { search: `%${search.toLowerCase()}%` },
      );
    }

    const skip = (page - 1) * limit;
    qb.orderBy('project.createdAt', 'DESC').skip(skip).take(limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string, user: User): Promise<Project> {
    const project = await this.projectRepo.findOne({
      where: { id },
      relations: ['members', 'members.user', 'organization', 'creator'],
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    await this.accessService.assertProjectAccess(id, user);
    return project;
  }

  async update(id: string, dto: UpdateProjectDto, user: User): Promise<Project> {
    const project = await this.accessService.assertProjectAccess(id, user);
    await this.accessService.assertCanManageProject(project, user);

    Object.assign(project, dto);
    return this.projectRepo.save(project);
  }

  async remove(id: string, user: User): Promise<void> {
    const project = await this.accessService.assertProjectAccess(id, user);
    await this.accessService.assertCanManageProject(project, user);
    await this.projectRepo.softDelete(id);
  }

  async addMember(
    projectId: string,
    dto: AddMemberDto,
    user: User,
  ): Promise<ProjectMember> {
    const project = await this.accessService.assertProjectAccess(projectId, user);
    await this.accessService.assertCanManageProject(project, user);
    await this.accessService.assertMemberCanBeAdded(project, dto);

    const existing = await this.memberRepo.findOne({
      where: { projectId, userId: dto.userId },
    });
    if (existing) {
      throw new ConflictException('User is already a member of this project');
    }

    const member = this.memberRepo.create({
      projectId,
      userId: dto.userId,
      role: dto.role ?? ProjectMemberRole.VOLUNTEER,
    });
    return this.memberRepo.save(member);
  }

  async getMembers(projectId: string, user: User): Promise<ProjectMember[]> {
    await this.accessService.assertProjectAccess(projectId, user);

    return this.memberRepo.find({
      where: { projectId },
      relations: ['user'],
      order: { createdAt: 'ASC' },
    });
  }

  async removeMember(
    projectId: string,
    userId: string,
    user: User,
  ): Promise<void> {
    const project = await this.accessService.assertProjectAccess(projectId, user);
    await this.accessService.assertCanManageProject(project, user);

    const member = await this.memberRepo.findOne({
      where: { projectId, userId },
    });
    if (!member) {
      throw new NotFoundException('Project member not found');
    }

    if (member.role === ProjectMemberRole.COORDINATOR) {
      const coordinators = await this.memberRepo.count({
        where: { projectId, role: ProjectMemberRole.COORDINATOR },
      });
      if (coordinators <= 1) {
        throw new ForbiddenException(
          'You cannot remove the last coordinator from the project',
        );
      }
    }

    await this.memberRepo.remove(member);
  }
}
