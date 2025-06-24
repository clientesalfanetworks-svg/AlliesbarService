import { Module } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { InventoryController } from './inventory.controller';
import { ActionsListener } from '../common/event/listeners/actions.listener';
import { CommonModule } from 'src/common/common.module';
import { LowsListener } from '../common/event/listeners/low.listener';

@Module({
  imports: [CommonModule],
  controllers: [InventoryController],
  providers: [InventoryService, ActionsListener, LowsListener]
})
export class InventoryModule {}
