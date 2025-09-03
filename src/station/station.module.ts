import { Module } from '@nestjs/common';
import { StationService } from './station.service';
import { StationController } from './station.controller';
import { CommonModule } from 'src/common/common.module';
import { FinderStationService } from './service/FinderStation.service';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';

@Module({
  imports: [CommonModule, PaginationModule],
  controllers: [StationController],
  providers: [StationService, FinderStationService],
})
export class StationModule {}
