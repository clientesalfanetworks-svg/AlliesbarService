import { Module } from '@nestjs/common';
import { StationService } from './station.service';
import { StationController } from './station.controller';
import { CommonModule } from 'src/common/common.module';
import { FinderStationService } from './service/FinderStation.service';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';
import { StationCreateProcessor } from './service/station-create.processor.service';
import { StationCreateService } from './service/station-create.service';
import { BullModule } from '@nestjs/bull';

@Module({
  imports: [
    CommonModule,
    PaginationModule,
    BullModule.registerQueue({ name: 'station-create' }),

  ],
  controllers: [StationController],
  providers: [
    StationService,
    FinderStationService,
    StationCreateProcessor,
    StationCreateService
  ],
})
export class StationModule { }
