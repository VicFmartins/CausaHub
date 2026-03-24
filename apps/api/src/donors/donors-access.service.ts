import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccessControlService } from '../common/services/access-control.service';
import { Donor } from '../entities/donor.entity';
import { Project } from '../entities/project.entity';
import { User } from '../entities/user.entity';
import { CreateDonationDto } from './dto/create-donation.dto';

@Injectable()
export class DonorsAccessService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepo: Repository<Project>,
    private readonly accessControl: AccessControlService,
  ) {}

  isSuperAdmin(user: User): boolean {
    return this.accessControl.isSuperAdmin(user);
  }

  async getAccessibleOrganizationIds(user: User): Promise<string[]> {
    return this.accessControl.getAccessibleOrganizationIds(user);
  }

  async assertOrganizationReadAccess(
    user: User,
    organizationId: string,
  ): Promise<void> {
    await this.accessControl.assertOrganizationAccess(user, organizationId);
  }

  async assertOrganizationWriteAccess(
    user: User,
    organizationId: string,
  ): Promise<void> {
    await this.accessControl.assertOrganizationAccess(user, organizationId, {
      allowViewer: false,
    });
  }

  async assertDonorAccess(donor: Donor, user: User): Promise<void> {
    await this.accessControl.assertOrganizationAccess(user, donor.organizationId);
  }

  async assertDonationContext(
    dto: CreateDonationDto,
    user: User,
  ): Promise<{ donor: Donor; project: Project | null }> {
    await this.assertOrganizationWriteAccess(user, dto.organizationId);
    const donor = await this.accessControl.assertDonorBelongsToOrganization(
      dto.donorId,
      dto.organizationId,
    );
    const project = dto.projectId
      ? await this.accessControl.assertProjectBelongsToOrganization(
          dto.projectId,
          dto.organizationId,
        )
      : null;

    return { donor, project };
  }

  async incrementProjectAmountRaised(
    projectId: string,
    amount: number,
  ): Promise<void> {
    await this.projectRepo
      .createQueryBuilder()
      .update(Project)
      .set({
        amountRaised: () => 'amount_raised + :amount',
      })
      .where('id = :id', { id: projectId })
      .setParameter('amount', amount)
      .execute();
  }
}
