import { SetMetadata } from '@nestjs/common';

export const ORGANIZATION_SCOPE_KEY = 'organization_scope';

export type OrganizationScopeSource = 'body' | 'query' | 'params';

export interface OrganizationScopeMetadata {
  source: OrganizationScopeSource;
  key: string;
  required?: boolean;
  requireAdmin?: boolean;
  allowViewer?: boolean;
}

export const OrganizationScope = (
  source: OrganizationScopeSource,
  key = 'organizationId',
  options: Omit<OrganizationScopeMetadata, 'source' | 'key'> = {},
) =>
  SetMetadata(ORGANIZATION_SCOPE_KEY, {
    source,
    key,
    required: options.required ?? false,
    requireAdmin: options.requireAdmin ?? false,
    allowViewer: options.allowViewer ?? true,
  } satisfies OrganizationScopeMetadata);
