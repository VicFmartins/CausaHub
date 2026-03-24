import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Donation } from '../entities/donation.entity';
import { Donor } from '../entities/donor.entity';
import { User } from '../entities/user.entity';
import { CreateDonationDto } from './dto/create-donation.dto';
import { CreateDonorDto } from './dto/create-donor.dto';
import { DonationQueryDto } from './dto/donation-query.dto';
import { DonorQueryDto } from './dto/donor-query.dto';
import { UpdateDonorDto } from './dto/update-donor.dto';
import { DonorsAccessService } from './donors-access.service';

@Injectable()
export class DonorsService {
  constructor(
    @InjectRepository(Donor)
    private readonly donorRepo: Repository<Donor>,
    @InjectRepository(Donation)
    private readonly donationRepo: Repository<Donation>,
    private readonly accessService: DonorsAccessService,
  ) {}

  async createDonor(dto: CreateDonorDto, user: User): Promise<Donor> {
    await this.accessService.assertOrganizationWriteAccess(
      user,
      dto.organizationId,
    );
    const donor = this.donorRepo.create(dto);
    return this.donorRepo.save(donor);
  }

  async findAllDonors(
    query: DonorQueryDto,
    user: User,
  ): Promise<{
    data: Donor[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { search, type, organizationId, tag, page = 1, limit = 20 } = query;

    const qb = this.donorRepo
      .createQueryBuilder('donor')
      .where('donor.deleted_at IS NULL');

    if (!this.accessService.isSuperAdmin(user)) {
      const orgIds = await this.accessService.getAccessibleOrganizationIds(user);
      if (orgIds.length === 0) {
        return { data: [], total: 0, page, limit, totalPages: 0 };
      }
      if (organizationId) {
        await this.accessService.assertOrganizationReadAccess(user, organizationId);
        qb.andWhere('donor.organization_id = :organizationId', { organizationId });
      } else {
        qb.andWhere('donor.organization_id IN (:...orgIds)', { orgIds });
      }
    } else if (organizationId) {
      qb.andWhere('donor.organization_id = :organizationId', { organizationId });
    }

    if (search) {
      qb.andWhere(
        '(LOWER(donor.name) LIKE :search OR LOWER(COALESCE(donor.email, \'\')) LIKE :search)',
        { search: `%${search.toLowerCase()}%` },
      );
    }

    if (type) {
      qb.andWhere('donor.type = :type', { type });
    }

    if (tag) {
      qb.andWhere(':tag = ANY(string_to_array(donor.tags, \',\'))', { tag });
    }

    const skip = (page - 1) * limit;
    qb.orderBy('donor.name', 'ASC').skip(skip).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOneDonor(id: string, user: User): Promise<Donor> {
    const donor = await this.donorRepo.findOne({
      where: { id },
      relations: ['donations', 'donations.project'],
    });
    if (!donor) {
      throw new NotFoundException('Donor not found');
    }

    await this.accessService.assertDonorAccess(donor, user);
    return donor;
  }

  async updateDonor(id: string, dto: UpdateDonorDto, user: User): Promise<Donor> {
    const donor = await this.donorRepo.findOne({ where: { id } });
    if (!donor) {
      throw new NotFoundException('Donor not found');
    }

    await this.accessService.assertOrganizationWriteAccess(
      user,
      donor.organizationId,
    );
    Object.assign(donor, dto);
    return this.donorRepo.save(donor);
  }

  async removeDonor(id: string, user: User): Promise<void> {
    const donor = await this.donorRepo.findOne({ where: { id } });
    if (!donor) {
      throw new NotFoundException('Donor not found');
    }

    await this.accessService.assertOrganizationWriteAccess(
      user,
      donor.organizationId,
    );
    await this.donorRepo.softDelete(id);
  }

  async createDonation(dto: CreateDonationDto, user: User): Promise<Donation> {
    const { donor, project } = await this.accessService.assertDonationContext(
      dto,
      user,
    );

    return this.donorRepo.manager.transaction(async (manager) => {
      const donation = manager.create(Donation, {
        ...dto,
        donorId: donor.id,
        projectId: project?.id ?? null,
      });
      const saved = await manager.save(donation);

      await manager
        .createQueryBuilder()
        .update(Donor)
        .set({
          totalDonated: () => 'total_donated + :amount',
          lastDonationAt: new Date(),
        })
        .where('id = :id', { id: donor.id })
        .setParameter('amount', dto.amount)
        .execute();

      if (project?.id) {
        await this.accessService.incrementProjectAmountRaised(project.id, dto.amount);
      }

      return saved;
    });
  }

  async findAllDonations(
    query: DonationQueryDto,
    user: User,
  ): Promise<{
    data: Donation[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const {
      organizationId,
      donorId,
      projectId,
      method,
      dateFrom,
      dateTo,
      page = 1,
      limit = 20,
    } = query;

    const qb = this.donationRepo
      .createQueryBuilder('donation')
      .leftJoinAndSelect('donation.donor', 'donor')
      .leftJoinAndSelect('donation.project', 'project');

    if (!this.accessService.isSuperAdmin(user)) {
      const orgIds = await this.accessService.getAccessibleOrganizationIds(user);
      if (orgIds.length === 0) {
        return { data: [], total: 0, page, limit, totalPages: 0 };
      }

      if (organizationId) {
        await this.accessService.assertOrganizationReadAccess(user, organizationId);
        qb.where('donation.organization_id = :organizationId', { organizationId });
      } else {
        qb.where('donation.organization_id IN (:...orgIds)', { orgIds });
      }
    } else if (organizationId) {
      qb.where('donation.organization_id = :organizationId', { organizationId });
    }

    if (donorId) {
      qb.andWhere('donation.donor_id = :donorId', { donorId });
    }
    if (projectId) {
      qb.andWhere('donation.project_id = :projectId', { projectId });
    }
    if (method) {
      qb.andWhere('donation.method = :method', { method });
    }
    if (dateFrom) {
      qb.andWhere('donation.date >= :dateFrom', { dateFrom });
    }
    if (dateTo) {
      qb.andWhere('donation.date <= :dateTo', { dateTo });
    }

    const skip = (page - 1) * limit;
    qb.orderBy('donation.date', 'DESC').skip(skip).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getDonationsSummary(
    query: DonationQueryDto,
    user: User,
  ): Promise<{
    totalAmount: number;
    totalCount: number;
    byProject: { projectId: string; projectTitle: string; total: number; count: number }[];
    byMethod: { method: string; total: number; count: number }[];
    byMonth: { month: string; total: number; count: number }[];
  }> {
    const { organizationId, dateFrom, dateTo } = query;

    const buildBase = async () => {
      const qb = this.donationRepo.createQueryBuilder('donation');

      if (!this.accessService.isSuperAdmin(user)) {
        const orgIds = await this.accessService.getAccessibleOrganizationIds(user);
        if (orgIds.length === 0) {
          return null;
        }

        if (organizationId) {
          await this.accessService.assertOrganizationReadAccess(user, organizationId);
          qb.where('donation.organization_id = :organizationId', { organizationId });
        } else {
          qb.where('donation.organization_id IN (:...orgIds)', { orgIds });
        }
      } else if (organizationId) {
        qb.where('donation.organization_id = :organizationId', { organizationId });
      }

      if (dateFrom) {
        qb.andWhere('donation.date >= :dateFrom', { dateFrom });
      }
      if (dateTo) {
        qb.andWhere('donation.date <= :dateTo', { dateTo });
      }
      return qb;
    };

    const baseQb = await buildBase();
    if (!baseQb) {
      return { totalAmount: 0, totalCount: 0, byProject: [], byMethod: [], byMonth: [] };
    }

    const totals = await baseQb
      .clone()
      .select('COALESCE(SUM(donation.amount), 0)', 'totalAmount')
      .addSelect('COUNT(donation.id)', 'totalCount')
      .getRawOne<{ totalAmount: string; totalCount: string }>();

    const byProject = await baseQb
      .clone()
      .leftJoin('donation.project', 'project')
      .select('donation.project_id', 'projectId')
      .addSelect("COALESCE(project.title, 'Without project')", 'projectTitle')
      .addSelect('SUM(donation.amount)', 'total')
      .addSelect('COUNT(donation.id)', 'count')
      .groupBy('donation.project_id')
      .addGroupBy('project.title')
      .orderBy('total', 'DESC')
      .getRawMany<{ projectId: string; projectTitle: string; total: string; count: string }>();

    const byMethod = await baseQb
      .clone()
      .select('donation.method', 'method')
      .addSelect('SUM(donation.amount)', 'total')
      .addSelect('COUNT(donation.id)', 'count')
      .groupBy('donation.method')
      .orderBy('total', 'DESC')
      .getRawMany<{ method: string; total: string; count: string }>();

    const byMonth = await baseQb
      .clone()
      .select("TO_CHAR(donation.date, 'YYYY-MM')", 'month')
      .addSelect('SUM(donation.amount)', 'total')
      .addSelect('COUNT(donation.id)', 'count')
      .groupBy("TO_CHAR(donation.date, 'YYYY-MM')")
      .orderBy('month', 'ASC')
      .getRawMany<{ month: string; total: string; count: string }>();

    return {
      totalAmount: parseFloat(totals?.totalAmount ?? '0'),
      totalCount: parseInt(totals?.totalCount ?? '0', 10),
      byProject: byProject.map((entry) => ({
        projectId: entry.projectId,
        projectTitle: entry.projectTitle,
        total: parseFloat(entry.total),
        count: parseInt(entry.count, 10),
      })),
      byMethod: byMethod.map((entry) => ({
        method: entry.method,
        total: parseFloat(entry.total),
        count: parseInt(entry.count, 10),
      })),
      byMonth: byMonth.map((entry) => ({
        month: entry.month,
        total: parseFloat(entry.total),
        count: parseInt(entry.count, 10),
      })),
    };
  }
}
