import { Injectable, OnModuleInit } from '@nestjs/common';
import { RESOURCE_POLICIES } from 'src/config/policies';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';

@Injectable()
export class PermissionsService implements OnModuleInit {
  constructor(private tenantPrisma: TenantPrismaService) {}
  onModuleInit() {
    Object.entries(RESOURCE_POLICIES).map(([k, v]) => {
      console.log('Key', k);
      console.log('Value', v);
    });
  }
}
