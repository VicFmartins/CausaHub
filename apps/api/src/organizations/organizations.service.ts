import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { AccessControlService } from '../common/services/access-control.service';
import { OrgRole, UserRole } from '../common/enums/role.enum';
import { Organization } from '../entities/organization.entity';
import { UserOrganization } from '../entities/user-organization.entity';
import { User } from '../entities/user.entity';
import { AddOrganizationMemberDto } from './dto/add-organization-member.dto';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { InviteOrganizationMemberDto } from './dto/invite-organization-member.dto';
import { UpdateOrganizationMemberDto } from './dto/update-organization-member.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';

export interface OrganizationSummary {
  id: string;
  name: string;
  cnpj: string | null;
  email: string | null;
  phone: string | null;
  description: string | null;
  logoUrl: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  memberCount: number;
  membershipRole: OrgRole | null;
}

export interface OrganizationMemberView {
  id: string;
  userId: string;
  organizationId: string;
  role: OrgRole;
  createdAt: Date;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    isActive: boolean;
  };
}

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization)
    private readonly organizationRepo: Repository<Organization>,
    @InjectRepository(UserOrganization)
    private readonly userOrganizationRepo: Repository<UserOrganization>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly accessControl: AccessControlService,
  ) {}

  async create(
    dto: CreateOrganizationDto,
    actor: User,
  ): Promise<OrganizationSummary> {
    return this.organizationRepo.manager.transaction(async (manager) => {
      if (dto.cnpj) {
        await this.assertUniqueCnpj(dto.cnpj, manager);
      }

      const organization = manager.create(Organization, {
        name: dto.name,
        cnpj: dto.cnpj ?? null,
        email: dto.email ?? null,
        phone: dto.phone ?? null,
        description: dto.description ?? null,
        logoUrl: dto.logoUrl ?? null,
      });

      const savedOrganization = await manager.save(organization);
      const membership = manager.create(UserOrganization, {
        userId: actor.id,
        organizationId: savedOrganization.id,
        role: OrgRole.ADMIN,
      });
      await manager.save(membership);
      await this.syncUserRole(actor.id, manager);

      return this.buildOrganizationSummary(
        savedOrganization,
        OrgRole.ADMIN,
        manager,
      );
    });
  }

  async findAll(actor: User): Promise<OrganizationSummary[]> {
    if (this.accessControl.isSuperAdmin(actor)) {
      const organizations = await this.organizationRepo.find({
        order: { name: 'ASC' },
      });

      return Promise.all(
        organizations.map((organization) =>
          this.buildOrganizationSummary(organization, null),
        ),
      );
    }

    const memberships = await this.userOrganizationRepo.find({
      where: { userId: actor.id },
      relations: ['organization'],
      order: { organization: { name: 'ASC' } },
    });

    return Promise.all(
      memberships.map((membership) =>
        this.buildOrganizationSummary(
          membership.organization,
          membership.role,
        ),
      ),
    );
  }

  async findOneForActor(
    organizationId: string,
    actor: User,
  ): Promise<OrganizationSummary> {
    const membershipRole = await this.assertOrganizationReadable(
      organizationId,
      actor,
    );
    const organization = await this.findOrganizationOrFail(organizationId);

    return this.buildOrganizationSummary(organization, membershipRole);
  }

  async update(
    organizationId: string,
    dto: UpdateOrganizationDto,
    actor: User,
  ): Promise<OrganizationSummary> {
    await this.accessControl.assertOrganizationAccess(actor, organizationId, {
      requireAdmin: true,
      allowViewer: false,
    });

    return this.organizationRepo.manager.transaction(async (manager) => {
      const organization = await this.findOrganizationOrFail(
        organizationId,
        manager,
      );

      if (dto.cnpj && dto.cnpj !== organization.cnpj) {
        await this.assertUniqueCnpj(dto.cnpj, manager);
      }

      Object.assign(organization, {
        name: dto.name ?? organization.name,
        cnpj: dto.cnpj ?? organization.cnpj,
        email: dto.email ?? organization.email,
        phone: dto.phone ?? organization.phone,
        description: dto.description ?? organization.description,
        logoUrl: dto.logoUrl ?? organization.logoUrl,
      });

      const saved = await manager.save(organization);
      const membershipRole = this.accessControl.isSuperAdmin(actor)
        ? null
        : (
            await this.userOrganizationRepo.findOne({
              where: { userId: actor.id, organizationId },
            })
          )?.role ?? null;

      return this.buildOrganizationSummary(saved, membershipRole, manager);
    });
  }

  async listMembers(
    organizationId: string,
    actor: User,
  ): Promise<OrganizationMemberView[]> {
    await this.accessControl.assertOrganizationAccess(actor, organizationId, {
      requireAdmin: true,
      allowViewer: false,
    });

    const memberships = await this.userOrganizationRepo.find({
      where: { organizationId },
      relations: ['user'],
      order: { createdAt: 'ASC' },
    });

    return memberships.map((membership) => ({
      id: membership.id,
      userId: membership.userId,
      organizationId: membership.organizationId,
      role: membership.role,
      createdAt: membership.createdAt,
      user: {
        id: membership.user.id,
        name: membership.user.name,
        email: membership.user.email,
        role: membership.user.role,
        isActive: membership.user.isActive,
      },
    }));
  }

  async addMember(
    organizationId: string,
    dto: AddOrganizationMemberDto,
    actor: User,
  ): Promise<OrganizationMemberView> {
    await this.accessControl.assertOrganizationAccess(actor, organizationId, {
      requireAdmin: true,
      allowViewer: false,
    });

    await this.findOrganizationOrFail(organizationId);
    const user = await this.accessControl.assertUserExists(dto.userId);

    return this.organizationRepo.manager.transaction(async (manager) => {
      const existing = await manager.findOne(UserOrganization, {
        where: { organizationId, userId: dto.userId },
      });
      if (existing) {
        throw new ConflictException(
          'User already belongs to this organization',
        );
      }

      const membership = manager.create(UserOrganization, {
        organizationId,
        userId: dto.userId,
        role: dto.role ?? OrgRole.MEMBER,
      });
      const saved = await manager.save(membership);

      await this.syncUserRole(user.id, manager);

      const savedWithUser = await manager.findOne(UserOrganization, {
        where: { id: saved.id },
        relations: ['user'],
      });
      if (!savedWithUser) {
        throw new NotFoundException('Organization member not found');
      }

      return {
        id: savedWithUser.id,
        userId: savedWithUser.userId,
        organizationId: savedWithUser.organizationId,
        role: savedWithUser.role,
        createdAt: savedWithUser.createdAt,
        user: {
          id: savedWithUser.user.id,
          name: savedWithUser.user.name,
          email: savedWithUser.user.email,
          role: savedWithUser.user.role,
          isActive: savedWithUser.user.isActive,
        },
      };
    });
  }

  async inviteMember(
    organizationId: string,
    dto: InviteOrganizationMemberDto,
    actor: User,
  ): Promise<OrganizationMemberView> {
    await this.accessControl.assertOrganizationAccess(actor, organizationId, {
      requireAdmin: true,
      allowViewer: false,
    });

    await this.findOrganizationOrFail(organizationId);

    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.userRepo
      .createQueryBuilder('user')
      .where('LOWER(user.email) = :email', { email: normalizedEmail })
      .getOne();

    if (!user) {
      throw new NotFoundException('User with this e-mail was not found');
    }

    return this.addMember(
      organizationId,
      {
        userId: user.id,
        role: dto.role,
      },
      actor,
    );
  }

  async updateMemberRole(
    organizationId: string,
    userId: string,
    dto: UpdateOrganizationMemberDto,
    actor: User,
  ): Promise<OrganizationMemberView> {
    await this.accessControl.assertOrganizationAccess(actor, organizationId, {
      requireAdmin: true,
      allowViewer: false,
    });

    return this.organizationRepo.manager.transaction(async (manager) => {
      const membership = await manager.findOne(UserOrganization, {
        where: { organizationId, userId },
        relations: ['user'],
      });
      if (!membership) {
        throw new NotFoundException('Organization member not found');
      }

      if (
        membership.role === OrgRole.ADMIN &&
        dto.role !== OrgRole.ADMIN &&
        (await this.countAdmins(organizationId, manager)) <= 1
      ) {
        throw new UnprocessableEntityException(
          'An organization must keep at least one admin member',
        );
      }

      membership.role = dto.role;
      const saved = await manager.save(membership);
      await this.syncUserRole(userId, manager);

      return {
        id: saved.id,
        userId: saved.userId,
        organizationId: saved.organizationId,
        role: saved.role,
        createdAt: saved.createdAt,
        user: {
          id: membership.user.id,
          name: membership.user.name,
          email: membership.user.email,
          role:
            (await manager.findOne(User, { where: { id: membership.user.id } }))
              ?.role ?? membership.user.role,
          isActive: membership.user.isActive,
        },
      };
    });
  }

  async removeMember(
    organizationId: string,
    userId: string,
    actor: User,
  ): Promise<void> {
    await this.accessControl.assertOrganizationAccess(actor, organizationId, {
      requireAdmin: true,
      allowViewer: false,
    });

    await this.organizationRepo.manager.transaction(async (manager) => {
      const membership = await manager.findOne(UserOrganization, {
        where: { organizationId, userId },
      });
      if (!membership) {
        throw new NotFoundException('Organization member not found');
      }

      if (
        membership.role === OrgRole.ADMIN &&
        (await this.countAdmins(organizationId, manager)) <= 1
      ) {
        throw new UnprocessableEntityException(
          'An organization must keep at least one admin member',
        );
      }

      await manager.remove(membership);
      await this.syncUserRole(userId, manager);
    });
  }

  private async assertOrganizationReadable(
    organizationId: string,
    actor: User,
  ): Promise<OrgRole | null> {
    if (this.accessControl.isSuperAdmin(actor)) {
      return null;
    }

    const membership = await this.accessControl.assertOrganizationAccess(
      actor,
      organizationId,
    );

    return membership?.role ?? null;
  }

  private async buildOrganizationSummary(
    organization: Organization,
    membershipRole: OrgRole | null,
    manager?: EntityManager,
  ): Promise<OrganizationSummary> {
    const repo = manager?.getRepository(UserOrganization) ?? this.userOrganizationRepo;
    const memberCount = await repo.count({
      where: { organizationId: organization.id },
    });

    return {
      id: organization.id,
      name: organization.name,
      cnpj: organization.cnpj,
      email: organization.email,
      phone: organization.phone,
      description: organization.description,
      logoUrl: organization.logoUrl,
      isActive: organization.isActive,
      createdAt: organization.createdAt,
      updatedAt: organization.updatedAt,
      memberCount,
      membershipRole,
    };
  }

  private async countAdmins(
    organizationId: string,
    manager?: EntityManager,
  ): Promise<number> {
    const repo = manager?.getRepository(UserOrganization) ?? this.userOrganizationRepo;
    return repo.count({
      where: { organizationId, role: OrgRole.ADMIN },
    });
  }

  private async assertUniqueCnpj(
    cnpj: string,
    manager?: EntityManager,
  ): Promise<void> {
    const repo = manager?.getRepository(Organization) ?? this.organizationRepo;
    const existing = await repo.findOne({ where: { cnpj } });
    if (existing) {
      throw new ConflictException('Organization CNPJ already registered');
    }
  }

  private async findOrganizationOrFail(
    organizationId: string,
    manager?: EntityManager,
  ): Promise<Organization> {
    const repo = manager?.getRepository(Organization) ?? this.organizationRepo;
    const organization = await repo.findOne({ where: { id: organizationId } });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return organization;
  }

  private async syncUserRole(
    userId: string,
    manager?: EntityManager,
  ): Promise<void> {
    const userRepo = manager?.getRepository(User) ?? this.userRepo;
    const membershipRepo =
      manager?.getRepository(UserOrganization) ?? this.userOrganizationRepo;
    const user = await userRepo.findOne({ where: { id: userId } });

    if (!user || user.role === UserRole.SUPER_ADMIN) {
      return;
    }

    const adminMemberships = await membershipRepo.count({
      where: { userId, role: OrgRole.ADMIN },
    });

    if (adminMemberships > 0 && user.role !== UserRole.ORG_ADMIN) {
      user.role = UserRole.ORG_ADMIN;
      await userRepo.save(user);
      return;
    }

    if (adminMemberships === 0 && user.role === UserRole.ORG_ADMIN) {
      user.role = UserRole.ORG_MEMBER;
      await userRepo.save(user);
    }
  }
}
