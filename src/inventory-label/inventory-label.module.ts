import { Module } from '@nestjs/common';
import { InventoryLabelService } from './inventory-label.service';
import { InventoryLabelController } from './inventory-label.controller';
import { CommonModule } from 'src/common/common.module';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';

@Module({
  imports: [
    CommonModule,
    PaginationModule
  ],
  controllers: [InventoryLabelController],
  providers: [
    InventoryLabelService
  ],
})
export class InventoryLabelModule { }