import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  ORGANIZATION_SCOPE_KEY,
  OrganizationScopeMetadata,
} from '../decorators/organization-scope.decorator';
import { AccessControlService } from '../services/access-control.service';
import { User } from '../../entities/user.entity';

@Injectable()
export class OrganizationGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly accessControl: AccessControlService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const metadata =
      this.reflector.getAllAndOverride<OrganizationScopeMetadata>(
        ORGANIZATION_SCOPE_KEY,
        [context.getHandler(), context.getClass()],
      );

    if (!metadata) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      body: Record<string, string | undefined>;
      query: Record<string, string | undefined>;
      params: Record<string, string | undefined>;
      user: User;
    }>();

    const organizationId = request[metadata.source]?.[metadata.key];

    if (!organizationId) {
      if (metadata.required) {
        throw new BadRequestException(
          `${metadata.key} is required for this operation`,
        );
      }
      return true;
    }

    await this.accessControl.assertOrganizationAccess(
      request.user,
      organizationId,
      {
        requireAdmin: metadata.requireAdmin,
        allowViewer: metadata.allowViewer,
      },
    );

    return true;
  }
}
