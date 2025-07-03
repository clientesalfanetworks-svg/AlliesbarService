import { Module } from '@nestjs/common';
import { InventoryLabelService } from './inventory-label.service';
import { InventoryLabelController } from './inventory-label.controller';

@Module({
  controllers: [InventoryLabelController],
  providers: [InventoryLabelService],
})
export class InventoryLabelModule {}
