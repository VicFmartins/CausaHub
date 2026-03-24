import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { OrgRole } from '../common/enums/role.enum';
import { Organization } from './organization.entity';
import { User } from './user.entity';

@Entity('user_organizations')
@Unique(['userId', 'organizationId'])
export class UserOrganization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @JoinColumn({ name: 'user_id' })
  @ManyToOne(() => User, (user) => user.userOrganizations, { onDelete: 'CASCADE' })
  user: User;

  @Column({ name: 'organization_id', type: 'uuid' })
  organizationId: string;

  @JoinColumn({ name: 'organization_id' })
  @ManyToOne(() => Organization, (org) => org.userOrganizations, { onDelete: 'CASCADE' })
  organization: Organization;

  @Column({
    type: 'enum',
    enum: OrgRole,
    default: OrgRole.MEMBER,
  })
  role: OrgRole;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
