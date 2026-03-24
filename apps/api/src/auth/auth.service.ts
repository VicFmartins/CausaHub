import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { User } from '../entities/user.entity';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { UsersService } from '../users/users.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './strategies/jwt.strategy';

function parseDurationToSeconds(value: string): number {
  const match = value.match(/^(\d+)([smhd])$/i);
  if (!match) {
    return 900;
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const factor =
    unit === 's'
      ? 1
      : unit === 'm'
      ? 60
      : unit === 'h'
      ? 60 * 60
      : 60 * 60 * 24;

  return amount * factor;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: CreateUserDto): Promise<AuthResponseDto> {
    const user = await this.usersService.create(dto);
    this.logAuthEvent('register_success', {
      userId: user.id,
      email: user.email,
    });
    return this.buildTokenResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || !user.isActive) {
      this.logAuthEvent('login_failed', { email: dto.email });
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordOk = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordOk) {
      this.logAuthEvent('login_failed', { email: dto.email, userId: user.id });
      throw new UnauthorizedException('Invalid credentials');
    }

    this.logAuthEvent('login_success', { email: user.email, userId: user.id });
    return this.buildTokenResponse(user);
  }

  async refresh(user: User): Promise<AuthResponseDto> {
    this.logAuthEvent('refresh_success', {
      email: user.email,
      userId: user.id,
    });
    return this.buildTokenResponse(user);
  }

  async logout(userId: string): Promise<void> {
    await this.usersService.updateRefreshToken(userId, null);
    this.logAuthEvent('logout_success', { userId });
  }

  private async buildTokenResponse(user: User): Promise<AuthResponseDto> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessTokenTtl = this.config.get<string>('auth.jwtExpiresIn', '15m');
    const expiresIn = parseDurationToSeconds(accessTokenTtl);
    const jwtSecret = this.config.get<string>('auth.jwtSecret');
    const refreshSecret = this.config.get<string>('auth.jwtRefreshSecret');

    if (!jwtSecret || !refreshSecret) {
      throw new Error('JWT secrets are not configured');
    }

    // Generate a short random jti to include in the refresh token.
    // bcrypt truncates input at 72 bytes — JWT strings share the same header
    // bytes, so hashing the full JWT would not distinguish between tokens for
    // the same user. Hashing only the random jti avoids this issue.
    const jti = randomUUID();

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: jwtSecret,
        expiresIn: accessTokenTtl,
      }),
      this.jwtService.signAsync({ ...payload, jti }, {
        secret: refreshSecret,
        expiresIn: '7d',
      }),
    ]);

    await this.usersService.updateRefreshToken(user.id, jti);

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresIn,
      },
    };
  }

  private logAuthEvent(
    event: string,
    payload: Record<string, string | number | null | undefined>,
  ): void {
    this.logger.log(
      JSON.stringify({
        type: 'auth',
        event,
        ...payload,
      }),
    );
  }
}
