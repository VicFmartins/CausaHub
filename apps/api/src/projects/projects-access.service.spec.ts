import { ProjectMemberRole } from '../common/enums/project.enum';
import { ProjectsAccessService } from './projects-access.service';

describe('ProjectsAccessService', () => {
  const projectRepo = {
    findOne: jest.fn(),
  };

  const memberRepo = {
    findOne: jest.fn(),
  };

  const accessControl = {
    isSuperAdmin: jest.fn(),
    assertOrganizationAccess: jest.fn(),
    assertUserBelongsToOrganization: jest.fn(),
    getAccessibleOrganizationIds: jest.fn(),
  };

  let service: ProjectsAccessService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ProjectsAccessService(
      projectRepo as never,
      memberRepo as never,
      accessControl as never,
    );
  });

  it('requires the added member to belong to the same organization', async () => {
    accessControl.assertUserBelongsToOrganization.mockResolvedValue(undefined);

    await service.assertMemberCanBeAdded(
      {
        id: 'project-1',
        organizationId: 'org-1',
      } as never,
      {
        userId: 'user-1',
        role: ProjectMemberRole.VOLUNTEER,
      },
    );

    expect(accessControl.assertUserBelongsToOrganization).toHaveBeenCalledWith(
      'user-1',
      'org-1',
    );
  });
});
