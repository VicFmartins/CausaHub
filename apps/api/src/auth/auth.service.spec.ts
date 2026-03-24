import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UserRole } from '../common/enums/role.enum';
import { AuthService } from './auth.service';

jest.mock('bcryptjs', () => ({
  compare: jest.fn(),
}));

describe('AuthService', () => {
  const usersService = {
    create: jest.fn(),
    findByEmail: jest.fn(),
    updateRefreshToken: jest.fn(),
  };

  const jwtService = {
    signAsync: jest.fn(),
  } as unknown as JwtService;

  const configService = {
    get: jest.fn((key: string, fallback?: string) => {
      const values: Record<string, string> = {
        'auth.jwtExpiresIn': '15m',
        'auth.jwtSecret': 'access-secret',
        'auth.jwtRefreshSecret': 'refresh-secret',
      };
      return values[key] ?? fallback;
    }),
  } as unknown as ConfigService;

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(usersService as never, jwtService, configService);
  });

  it('registers new users with the default member role', async () => {
    usersService.create.mockResolvedValue({
      id: 'user-1',
      name: 'Maria',
      email: 'maria@ong.org',
      role: UserRole.ORG_MEMBER,
    });
    (jwtService.signAsync as jest.Mock)
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');

    const result = await service.register({
      name: 'Maria',
      email: 'maria@ong.org',
      password: 'senha-forte',
    });

    expect(usersService.create).toHaveBeenCalledWith({
      name: 'Maria',
      email: 'maria@ong.org',
      password: 'senha-forte',
    });
    expect(result.user.role).toBe(UserRole.ORG_MEMBER);
    expect(usersService.updateRefreshToken).toHaveBeenCalledWith(
      'user-1',
      expect.any(String),
    );
  });

  it('rejects login when the user is inactive', async () => {
    usersService.findByEmail.mockResolvedValue({
      id: 'user-1',
      isActive: false,
    });

    await expect(
      service.login({
        email: 'maria@ong.org',
        password: 'senha-forte',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects login when the password is invalid', async () => {
    usersService.findByEmail.mockResolvedValue({
      id: 'user-1',
      email: 'maria@ong.org',
      isActive: true,
      passwordHash: 'hash',
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    await expect(
      service.login({
        email: 'maria@ong.org',
        password: 'senha-forte',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
