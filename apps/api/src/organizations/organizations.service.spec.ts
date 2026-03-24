import { OrgRole, UserRole } from '../common/enums/role.enum';
import { OrganizationsService } from './organizations.service';

describe('OrganizationsService', () => {
  const organizationRepo = {
    manager: { transaction: jest.fn() },
    find: jest.fn(),
    findOne: jest.fn(),
  };

  const userOrganizationRepo = {
    find: jest.fn(),
    count: jest.fn(),
    findOne: jest.fn(),
  };

  const userRepo = {
    findOne: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const accessControl = {
    isSuperAdmin: jest.fn(),
    assertOrganizationAccess: jest.fn(),
    assertUserExists: jest.fn(),
  };

  let service: OrganizationsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new OrganizationsService(
      organizationRepo as never,
      userOrganizationRepo as never,
      userRepo as never,
      accessControl as never,
    );
  });

  it('lists memberships for the current user when not super admin', async () => {
    accessControl.isSuperAdmin.mockReturnValue(false);
    userOrganizationRepo.find.mockResolvedValue([
      {
        role: OrgRole.ADMIN,
        organization: {
          id: 'org-1',
          name: 'Instituto',
          cnpj: null,
          email: null,
          phone: null,
          description: null,
          logoUrl: null,
          isActive: true,
          createdAt: new Date('2026-03-22T00:00:00.000Z'),
          updatedAt: new Date('2026-03-22T00:00:00.000Z'),
        },
      },
    ]);
    userOrganizationRepo.count.mockResolvedValue(3);

    const result = await service.findAll({
      id: 'user-1',
      role: UserRole.ORG_MEMBER,
    } as never);

    expect(result).toHaveLength(1);
    expect(result[0].membershipRole).toBe(OrgRole.ADMIN);
    expect(result[0].memberCount).toBe(3);
  });

  it('prevents removing the last admin of an organization', async () => {
    accessControl.assertOrganizationAccess.mockResolvedValue(undefined);
    const manager = {
      findOne: jest.fn().mockResolvedValue({
        id: 'membership-1',
        organizationId: 'org-1',
        userId: 'user-1',
        role: OrgRole.ADMIN,
      }),
      count: jest.fn().mockResolvedValue(1),
      remove: jest.fn(),
      getRepository: jest.fn().mockReturnValue({
        count: jest.fn().mockResolvedValue(1),
        findOne: jest.fn().mockResolvedValue({
          id: 'user-1',
          role: UserRole.ORG_ADMIN,
        }),
        save: jest.fn(),
      }),
    };
    organizationRepo.manager.transaction.mockImplementation(async (callback) =>
      callback(manager),
    );

    await expect(
      service.removeMember(
        'org-1',
        'user-1',
        { id: 'admin-1', role: UserRole.ORG_ADMIN } as never,
      ),
    ).rejects.toThrow('An organization must keep at least one admin member');
  });

  it('invites an existing user by e-mail', async () => {
    accessControl.assertOrganizationAccess.mockResolvedValue(undefined);
    organizationRepo.findOne.mockResolvedValue({
      id: 'org-1',
      name: 'Instituto',
    });
    userRepo.createQueryBuilder.mockReturnValue({
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue({
        id: 'user-2',
        name: 'Maria',
        email: 'maria@ong.org',
        role: UserRole.ORG_MEMBER,
        isActive: true,
      }),
    });
    accessControl.assertUserExists.mockResolvedValue({
      id: 'user-2',
      role: UserRole.ORG_MEMBER,
    });
    const manager = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          id: 'membership-2',
          userId: 'user-2',
          organizationId: 'org-1',
          role: OrgRole.MEMBER,
          createdAt: new Date('2026-03-23T00:00:00.000Z'),
          user: {
            id: 'user-2',
            name: 'Maria',
            email: 'maria@ong.org',
            role: UserRole.ORG_MEMBER,
            isActive: true,
          },
        }),
      create: jest.fn((_: unknown, value: unknown) => value),
      save: jest.fn(async (value: unknown) => value),
      getRepository: jest.fn().mockReturnValue({
        count: jest.fn().mockResolvedValue(0),
        findOne: jest.fn().mockResolvedValue({
          id: 'user-2',
          role: UserRole.ORG_MEMBER,
        }),
        save: jest.fn(),
      }),
    };
    organizationRepo.manager.transaction.mockImplementation(async (callback) =>
      callback(manager),
    );

    const result = await service.inviteMember(
      'org-1',
      { email: 'Maria@ong.org', role: OrgRole.MEMBER },
      { id: 'admin-1', role: UserRole.ORG_ADMIN } as never,
    );

    expect(result.user.email).toBe('maria@ong.org');
    expect(result.userId).toBe('user-2');
  });
});
