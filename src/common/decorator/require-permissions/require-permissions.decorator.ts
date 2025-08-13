import { SetMetadata } from '@nestjs/common';

interface Policy {
  source: string;
  action: string;
}

export const REQUIRE_POLICIES_KEY = 'require-policies';

export const RequirePermissions = (...policies: Policy[]) => {
  return SetMetadata(REQUIRE_POLICIES_KEY, policies);
};
