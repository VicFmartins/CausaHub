import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Donor } from '../entities/donor.entity';
import { Organization } from '../entities/organization.entity';
import { Project } from '../entities/project.entity';
import { UserOrganization } from '../entities/user-organization.entity';
import { User } from '../entities/user.entity';
import { AccessControlService } from './services/access-control.service';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserOrganization,
      User,
      Project,
      Donor,
      Organization,
    ]),
  ],
  providers: [AccessControlService],
  exports: [AccessControlService],
})
export class CommonModule {}
