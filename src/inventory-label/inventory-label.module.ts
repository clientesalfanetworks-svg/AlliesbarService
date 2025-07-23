import { Module } from '@nestjs/common';
import { InventoryLabelService } from './inventory-label.service';
import { InventoryLabelController } from './inventory-label.controller';
import { CommonModule } from 'src/common/common.module';

@Module({
  imports: [CommonModule],
  controllers: [InventoryLabelController],
  providers: [InventoryLabelService],
})
export class InventoryLabelModule { }
