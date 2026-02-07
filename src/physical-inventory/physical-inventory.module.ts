import { Module } from '@nestjs/common';
import { PhysicalInventoryService } from './physical-inventory.service';
import { PhysicalInventoryController } from './physical-inventory.controller';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';

@Module({
  imports: [PaginationModule],
  controllers: [PhysicalInventoryController],
  providers: [PhysicalInventoryService],
})
export class PhysicalInventoryModule {}
