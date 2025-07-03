import { Module } from '@nestjs/common';
import { InventoryActionService } from './inventory-action.service';
import { InventoryActionController } from './inventory-action.controller';

@Module({
  controllers: [InventoryActionController],
  providers: [InventoryActionService],
})
export class InventoryActionModule {}
