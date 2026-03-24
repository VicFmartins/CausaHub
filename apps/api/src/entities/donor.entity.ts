import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { DonorType } from '../common/enums/donor.enum';
import { Donation } from './donation.entity';
import { Organization } from './organization.entity';

export interface DonorAddress {
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
}

@Entity('donors')
export class Donor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'varchar', nullable: true, length: 255 })
  email: string | null;

  @Column({ type: 'varchar', nullable: true, length: 30 })
  phone: string | null;

  @Column({ type: 'varchar', nullable: true, length: 18, comment: 'CPF ou CNPJ sem formatação' })
  document: string | null;

  @Column({
    type: 'enum',
    enum: DonorType,
    default: DonorType.PERSON,
  })
  type: DonorType;

  @Column({ type: 'jsonb', nullable: true })
  address: DonorAddress | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'simple-array', nullable: true })
  tags: string[] | null;

  @Column({ name: 'organization_id', type: 'uuid' })
  organizationId: string;

  @JoinColumn({ name: 'organization_id' })
  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  organization: Organization;

  @Column({
    name: 'total_donated',
    type: 'decimal',
    precision: 14,
    scale: 2,
    default: 0,
  })
  totalDonated: number;

  @Column({ name: 'last_donation_at', type: 'timestamptz', nullable: true })
  lastDonationAt: Date | null;

  @OneToMany(() => Donation, (d) => d.donor)
  donations: Donation[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;
}
