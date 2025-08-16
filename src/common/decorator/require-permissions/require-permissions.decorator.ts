import { SetMetadata } from '@nestjs/common';

export interface Policy {
  resource: string;
  action: string;
  isSuper?: boolean;
}

export const REQUIRE_POLICIES_KEY = 'require-policies';

export const RequirePermissions = (...policies: Policy[]) => {
  return SetMetadata(REQUIRE_POLICIES_KEY, policies);
};
