import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Donation } from '../entities/donation.entity';
import { Donor } from '../entities/donor.entity';
import { Organization } from '../entities/organization.entity';
import { ProjectMember } from '../entities/project-member.entity';
import { Project } from '../entities/project.entity';
import { UserOrganization } from '../entities/user-organization.entity';
import { User } from '../entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get<string>('database.url'),
        entities: [User, Organization, UserOrganization, Project, ProjectMember, Donor, Donation],
        synchronize: config.get<string>('app.env') !== 'production',
        migrations: ['dist/database/migrations/*.js'],
        migrationsRun: false,
        logging: config.get<string>('app.env') === 'development',
        ssl:
          config.get<string>('app.env') === 'production'
            ? { rejectUnauthorized: false }
            : false,
      }),
      inject: [ConfigService],
    }),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
