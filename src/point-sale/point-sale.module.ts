import { Module } from '@nestjs/common';
import { PointSaleServiceCreateAndUpdate } from './service/point-sale.service';
import { PointSaleController } from './point-sale.controller';
import { FinderPointService } from './service/finder-point.service';
import { RemovePointService } from './service/remove-point.service';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';
import { CommonModule } from 'src/common/common.module';

@Module({
  imports: [PaginationModule, CommonModule],
  controllers: [PointSaleController],
  providers: [
    PointSaleServiceCreateAndUpdate,
    FinderPointService,
    RemovePointService
  ],
})
export class PointSaleModule { }
