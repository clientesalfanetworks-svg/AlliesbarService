import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

export interface Policy {
  resource: string;
  action: string;
}

export const POLICIES_KEY = 'policies';
export const RequirePermissions = (...policies: Policy[]) =>
  SetMetadata(POLICIES_KEY, policies);
