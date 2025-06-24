import { Module } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { InventoryController } from './inventory.controller';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { ActionsListener } from './event/listeners/actions.listener';
import { CommonModule } from 'src/common/common.module';

@Module({
  imports: [CommonModule],
  controllers: [InventoryController],
  providers: [InventoryService, ActionsListener]
})
export class InventoryModule {}
