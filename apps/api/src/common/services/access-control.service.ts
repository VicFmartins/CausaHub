import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { OrgRole, UserRole } from '../enums/role.enum';
import { Donor } from '../../entities/donor.entity';
import { Project } from '../../entities/project.entity';
import { UserOrganization } from '../../entities/user-organization.entity';
import { User } from '../../entities/user.entity';

interface OrganizationAccessOptions {
  requireAdmin?: boolean;
  allowViewer?: boolean;
}

@Injectable()
export class AccessControlService {
  constructor(
    @InjectRepository(UserOrganization)
    private readonly userOrganizationRepo: Repository<UserOrganization>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Project)
    private readonly projectRepo: Repository<Project>,
    @InjectRepository(Donor)
    private readonly donorRepo: Repository<Donor>,
  ) {}

  isSuperAdmin(user: User): boolean {
    return user.role === UserRole.SUPER_ADMIN;
  }

  async getOrganizationMembership(
    userId: string,
    organizationId: string,
  ): Promise<UserOrganization | null> {
    return this.userOrganizationRepo.findOne({
      where: { userId, organizationId },
    });
  }

  async getAccessibleOrganizationIds(user: User): Promise<string[]> {
    if (this.isSuperAdmin(user)) {
      return [];
    }

    const memberships = await this.userOrganizationRepo.find({
      where: { userId: user.id },
      select: ['organizationId'],
    });

    return memberships.map((membership) => membership.organizationId);
  }

  async getAdminOrganizationIds(user: User): Promise<string[]> {
    if (this.isSuperAdmin(user)) {
      return [];
    }

    const memberships = await this.userOrganizationRepo.find({
      where: { userId: user.id, role: OrgRole.ADMIN },
      select: ['organizationId'],
    });

    return memberships.map((membership) => membership.organizationId);
  }

  async assertOrganizationAccess(
    user: User,
    organizationId: string,
    options: OrganizationAccessOptions = {},
  ): Promise<UserOrganization | null> {
    if (this.isSuperAdmin(user)) {
      return null;
    }

    const membership = await this.getOrganizationMembership(
      user.id,
      organizationId,
    );

    if (!membership) {
      throw new ForbiddenException(
        'You do not have access to this organization',
      );
    }

    if (options.requireAdmin && membership.role !== OrgRole.ADMIN) {
      throw new ForbiddenException(
        'Only organization administrators can perform this action',
      );
    }

    if (options.allowViewer === false && membership.role === OrgRole.VIEWER) {
      throw new ForbiddenException(
        'Viewer members cannot perform write operations',
      );
    }

    return membership;
  }

  async assertUserBelongsToOrganization(
    userId: string,
    organizationId: string,
  ): Promise<void> {
    const membership = await this.getOrganizationMembership(
      userId,
      organizationId,
    );

    if (!membership) {
      throw new UnprocessableEntityException(
        'User does not belong to the informed organization',
      );
    }
  }

  async assertProjectBelongsToOrganization(
    projectId: string,
    organizationId: string,
  ): Promise<Project> {
    const project = await this.projectRepo.findOne({ where: { id: projectId } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    if (project.organizationId !== organizationId) {
      throw new UnprocessableEntityException(
        'Project does not belong to the informed organization',
      );
    }

    return project;
  }

  async assertDonorBelongsToOrganization(
    donorId: string,
    organizationId: string,
  ): Promise<Donor> {
    const donor = await this.donorRepo.findOne({ where: { id: donorId } });
    if (!donor) {
      throw new NotFoundException('Donor not found');
    }

    if (donor.organizationId !== organizationId) {
      throw new UnprocessableEntityException(
        'Donor does not belong to the informed organization',
      );
    }

    return donor;
  }

  async assertCanAccessUser(actor: User, targetUserId: string): Promise<void> {
    if (actor.id === targetUserId || this.isSuperAdmin(actor)) {
      return;
    }

    const adminOrganizationIds = await this.getAdminOrganizationIds(actor);
    if (adminOrganizationIds.length === 0) {
      throw new ForbiddenException('You do not have permission to access this user');
    }

    const sharedOrganizations = await this.userOrganizationRepo.count({
      where: {
        userId: targetUserId,
        organizationId: In(adminOrganizationIds),
      },
    });

    if (sharedOrganizations === 0) {
      throw new ForbiddenException('You do not have permission to access this user');
    }
  }

  async assertCanManageUser(actor: User, targetUserId: string): Promise<void> {
    await this.assertCanAccessUser(actor, targetUserId);

    if (actor.id === targetUserId) {
      return;
    }

    if (this.isSuperAdmin(actor)) {
      return;
    }

    const adminOrganizationIds = await this.getAdminOrganizationIds(actor);
    if (adminOrganizationIds.length === 0) {
      throw new ForbiddenException('You do not have permission to manage this user');
    }
  }

  async buildUserListScope(
    actor: User,
    organizationId?: string,
  ): Promise<string[] | undefined> {
    if (this.isSuperAdmin(actor)) {
      return organizationId ? [organizationId] : undefined;
    }

    if (!organizationId) {
      throw new ForbiddenException(
        'organizationId is required when listing users as an organization admin',
      );
    }

    await this.assertOrganizationAccess(actor, organizationId, {
      requireAdmin: true,
    });

    return [organizationId];
  }

  async assertUserExists(userId: string): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }
}
