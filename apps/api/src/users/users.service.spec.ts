import { UserRole } from '../common/enums/role.enum';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const usersRepo = {
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
  };

  const userOrganizationRepo = {
    count: jest.fn(),
  };

  const accessControl = {
    buildUserListScope: jest.fn(),
    assertCanAccessUser: jest.fn(),
    assertCanManageUser: jest.fn(),
  };

  let service: UsersService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UsersService(
      usersRepo as never,
      userOrganizationRepo as never,
      accessControl as never,
    );
  });

  it('always creates public registrations as ORG_MEMBER', async () => {
    usersRepo.findOne.mockResolvedValue(null);
    usersRepo.create.mockImplementation((value) => value);
    usersRepo.save.mockImplementation(async (value) => value);

    const created = await service.create({
      name: 'Maria',
      email: 'maria@ong.org',
      password: 'senha-forte',
    });

    expect(created.role).toBe(UserRole.ORG_MEMBER);
  });

  it('ignores malicious role and isActive changes on update', async () => {
    accessControl.assertCanManageUser.mockResolvedValue(undefined);
    usersRepo.findOne.mockResolvedValue({
      id: 'user-1',
      name: 'Maria',
      email: 'maria@ong.org',
      role: UserRole.ORG_MEMBER,
      isActive: true,
      passwordHash: 'hash',
      refreshToken: null,
    });
    usersRepo.save.mockImplementation(async (value) => value);

    const updated = await service.updateForActor(
      {
        id: 'admin-1',
        role: UserRole.SUPER_ADMIN,
      } as never,
      'user-1',
      {
        name: 'Maria Clara',
        role: UserRole.SUPER_ADMIN,
        isActive: false,
      } as never,
    );

    expect(updated.name).toBe('Maria Clara');
    expect(updated.role).toBe(UserRole.ORG_MEMBER);
    expect(updated.isActive).toBe(true);
  });
});
