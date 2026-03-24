export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ORG_ADMIN = 'ORG_ADMIN',
  ORG_MEMBER = 'ORG_MEMBER',
  VOLUNTEER = 'VOLUNTEER',
  READONLY = 'READONLY',
}

export enum OrgRole {
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
  VIEWER = 'VIEWER',
}

export enum ProjectStatus {
  PLANNING = 'PLANNING',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum ProjectMemberRole {
  COORDINATOR = 'COORDINATOR',
  VOLUNTEER = 'VOLUNTEER',
  OBSERVER = 'OBSERVER',
}

export enum DonorType {
  PERSON = 'PERSON',
  COMPANY = 'COMPANY',
}

export enum DonationMethod {
  PIX = 'PIX',
  BOLETO = 'BOLETO',
  CARD = 'CARD',
  TRANSFER = 'TRANSFER',
  OTHER = 'OTHER',
}

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive?: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthResponse {
  user: AuthUser;
  tokens: AuthTokens;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface Organization extends BaseEntity {
  name: string;
  cnpj?: string | null;
  email?: string | null;
  phone?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  isActive: boolean;
  memberCount: number;
  membershipRole: OrgRole | null;
}

export interface CreateOrganizationInput {
  name: string;
  cnpj?: string;
  email?: string;
  phone?: string;
  description?: string;
  logoUrl?: string;
}

export interface OrganizationMember {
  id: string;
  userId: string;
  organizationId: string;
  role: OrgRole;
  createdAt: string;
  user: AuthUser;
}

export interface InviteOrganizationMemberInput {
  email: string;
  role?: OrgRole;
}

export interface UpdateOrganizationInput extends CreateOrganizationInput {}

export interface Project extends BaseEntity {
  title: string;
  description?: string | null;
  status: ProjectStatus;
  startDate?: string | null;
  endDate?: string | null;
  budget?: number | null;
  amountRaised: number;
  organizationId: string;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: ProjectMemberRole;
  createdAt: string;
  user?: AuthUser;
}

export interface ProjectDetail extends Project {
  members: ProjectMember[];
}

export interface CreateProjectInput {
  title: string;
  description?: string;
  status?: ProjectStatus;
  startDate?: string;
  endDate?: string;
  budget?: number;
  organizationId: string;
}

export interface UpdateProjectInput {
  title?: string;
  description?: string;
  status?: ProjectStatus;
  startDate?: string;
  endDate?: string;
  budget?: number;
  amountRaised?: number;
}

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

export interface Donor extends BaseEntity {
  name: string;
  email?: string | null;
  phone?: string | null;
  document?: string | null;
  type: DonorType;
  address?: DonorAddress | null;
  notes?: string | null;
  tags?: string[] | null;
  organizationId: string;
  totalDonated: number;
  lastDonationAt?: string | null;
}

export interface DonorDetail extends Donor {
  donations: Donation[];
}

export interface CreateDonorInput {
  name: string;
  email?: string;
  phone?: string;
  document?: string;
  type: DonorType;
  address?: DonorAddress | null;
  notes?: string;
  tags?: string[] | null;
  organizationId: string;
}

export interface UpdateDonorInput {
  name?: string;
  email?: string;
  phone?: string;
  document?: string;
  type?: DonorType;
  address?: DonorAddress | null;
  notes?: string;
  tags?: string[] | null;
}

export interface CreateDonationInput {
  donorId: string;
  projectId?: string | null;
  organizationId: string;
  amount: number;
  date: string;
  method: DonationMethod;
  notes?: string;
  receiptUrl?: string;
}

export interface Donation {
  id: string;
  donorId: string;
  projectId?: string | null;
  organizationId: string;
  amount: number;
  date: string;
  method: DonationMethod;
  notes?: string | null;
  receiptUrl?: string | null;
  createdAt: string;
  donor?: Donor;
  project?: Project | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DonationSummary {
  totalAmount: number;
  totalCount: number;
  byProject: Array<{
    projectId: string;
    projectTitle: string;
    total: number;
    count: number;
  }>;
  byMethod: Array<{
    method: string;
    total: number;
    count: number;
  }>;
  byMonth: Array<{
    month: string;
    total: number;
    count: number;
  }>;
}

export interface EditalAnalysis {
  title: string;
  organization: string;
  deadline: string;
  totalBudget: string;
  eligibleAreas: string[];
  requiredDocuments: string[];
  eligibilityCriteria: string[];
  adherenceScore: number;
  adherenceReasons: string[];
  summary: string;
  recommendedActions: string[];
}

export interface AnalyzeEditalInput {
  text?: string;
  pdfUrl?: string;
  organizationContext?: string;
}

export interface AiLogSummary {
  date: string;
  totalCalls: number;
  successfulCalls: number;
  failedCalls: number;
  totalPromptTokens: number;
  totalResponseTokens: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
}
