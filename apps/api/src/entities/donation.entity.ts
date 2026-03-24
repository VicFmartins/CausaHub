import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { DonationMethod } from '../common/enums/donor.enum';
import { Donor } from './donor.entity';
import { Organization } from './organization.entity';
import { Project } from './project.entity';

@Entity('donations')
export class Donation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'donor_id', type: 'uuid' })
  donorId: string;

  @JoinColumn({ name: 'donor_id' })
  @ManyToOne(() => Donor, (d) => d.donations, { onDelete: 'CASCADE' })
  donor: Donor;

  @Column({ name: 'project_id', type: 'uuid', nullable: true })
  projectId: string | null;

  @JoinColumn({ name: 'project_id' })
  @ManyToOne(() => Project, { onDelete: 'SET NULL', nullable: true })
  project: Project | null;

  @Column({ name: 'organization_id', type: 'uuid' })
  organizationId: string;

  @JoinColumn({ name: 'organization_id' })
  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  organization: Organization;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  amount: number;

  @Column({ type: 'date' })
  date: Date;

  @Column({
    type: 'enum',
    enum: DonationMethod,
    default: DonationMethod.PIX,
  })
  method: DonationMethod;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ name: 'receipt_url', type: 'varchar', nullable: true })
  receiptUrl: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
