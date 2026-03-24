import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { AccessControlService } from '../common/services/access-control.service';
import { UserRole } from '../common/enums/role.enum';
import { UserOrganization } from '../entities/user-organization.entity';
import { User } from '../entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users.query.dto';
import { UpdateUserDto } from './dto/update-user.dto';

type SafeUser = Omit<User, 'passwordHash' | 'refreshToken'>;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    @InjectRepository(UserOrganization)
    private readonly userOrganizationRepo: Repository<UserOrganization>,
    private readonly accessControl: AccessControlService,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    const existing = await this.usersRepo.findOne({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('E-mail already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = this.usersRepo.create({
      name: dto.name,
      email: dto.email,
      passwordHash,
      role: UserRole.ORG_MEMBER,
    });

    return this.usersRepo.save(user);
  }

  async findAll(
    actor: User,
    query: ListUsersQueryDto,
  ): Promise<SafeUser[]> {
    const scopedOrganizationIds = await this.accessControl.buildUserListScope(
      actor,
      query.organizationId,
    );

    const qb = this.usersRepo
      .createQueryBuilder('user')
      .where('user.is_active = :isActive', { isActive: true });

    if (scopedOrganizationIds && scopedOrganizationIds.length > 0) {
      qb.innerJoin(
        'user.userOrganizations',
        'userOrganizations',
        'userOrganizations.organization_id IN (:...organizationIds)',
        {
          organizationIds: scopedOrganizationIds,
        },
      );
    }

    const users = await qb
      .select([
        'user.id',
        'user.name',
        'user.email',
        'user.role',
        'user.isActive',
        'user.createdAt',
        'user.updatedAt',
      ])
      .distinct(true)
      .orderBy('user.name', 'ASC')
      .getMany();

    return users.map((user) => this.sanitize(user));
  }

  async findById(id: string): Promise<User> {
    const user = await this.usersRepo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findOneForActor(actor: User, id: string): Promise<SafeUser> {
    await this.accessControl.assertCanAccessUser(actor, id);
    const user = await this.usersRepo.findOne({
      where: { id },
      relations: ['userOrganizations'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.sanitize(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { email } });
  }

  async updateForActor(
    actor: User,
    id: string,
    dto: UpdateUserDto,
  ): Promise<SafeUser> {
    await this.accessControl.assertCanManageUser(actor, id);

    const user = await this.findById(id);

    if (dto.password) {
      user.passwordHash = await bcrypt.hash(dto.password, 12);
    }
    if (dto.name !== undefined) {
      user.name = dto.name;
    }

    const saved = await this.usersRepo.save(user);
    return this.sanitize(saved);
  }

  async updateRefreshToken(id: string, token: string | null): Promise<void> {
    const hashed = token ? await bcrypt.hash(token, 10) : null;
    await this.usersRepo.update(id, { refreshToken: hashed });
  }

  private sanitize(user: User): SafeUser {
    // Strip sensitive fields from any user payload returned by the API.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, refreshToken, ...safe } = user;
    return safe;
  }
}
