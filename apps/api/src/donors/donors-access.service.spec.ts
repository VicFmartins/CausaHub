import { DonationMethod } from '../common/enums/donor.enum';
import { DonorsAccessService } from './donors-access.service';

describe('DonorsAccessService', () => {
  const projectRepo = {
    createQueryBuilder: jest.fn(),
  };

  const accessControl = {
    isSuperAdmin: jest.fn(),
    getAccessibleOrganizationIds: jest.fn(),
    assertOrganizationAccess: jest.fn(),
    assertDonorBelongsToOrganization: jest.fn(),
    assertProjectBelongsToOrganization: jest.fn(),
  };

  let service: DonorsAccessService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new DonorsAccessService(projectRepo as never, accessControl as never);
  });

  it('validates donor and project against the informed organization', async () => {
    accessControl.assertOrganizationAccess.mockResolvedValue(undefined);
    accessControl.assertDonorBelongsToOrganization.mockResolvedValue({
      id: 'donor-1',
      organizationId: 'org-1',
    });
    accessControl.assertProjectBelongsToOrganization.mockResolvedValue({
      id: 'project-1',
      organizationId: 'org-1',
    });

    const context = await service.assertDonationContext(
      {
        donorId: 'donor-1',
        projectId: 'project-1',
        organizationId: 'org-1',
        amount: 100,
        date: '2026-03-22',
        method: DonationMethod.PIX,
      },
      {
        id: 'user-1',
      } as never,
    );

    expect(accessControl.assertOrganizationAccess).toHaveBeenCalledWith(
      { id: 'user-1' },
      'org-1',
      { allowViewer: false },
    );
    expect(accessControl.assertDonorBelongsToOrganization).toHaveBeenCalledWith(
      'donor-1',
      'org-1',
    );
    expect(accessControl.assertProjectBelongsToOrganization).toHaveBeenCalledWith(
      'project-1',
      'org-1',
    );
    expect(context.project?.id).toBe('project-1');
  });
});
