import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Donation } from '../entities/donation.entity';
import { Donor } from '../entities/donor.entity';
import { Project } from '../entities/project.entity';
import { DonorsAccessService } from './donors-access.service';
import { DonorsController } from './donors.controller';
import { DonorsService } from './donors.service';

@Module({
  imports: [TypeOrmModule.forFeature([Donor, Donation, Project])],
  controllers: [DonorsController],
  providers: [DonorsAccessService, DonorsService],
  exports: [DonorsService],
})
export class DonorsModule {}
