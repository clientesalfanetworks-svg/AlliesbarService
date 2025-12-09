import { Module } from '@nestjs/common';
import { ClientBottleService } from './service/client-bottle.service';
import { ClientBottleController } from './client-bottle.controller';
import { BottleSyncService } from './sync/bottle-sync.service';
import { BottleLabelModule } from 'src/bottle-label/bottle-label.module';
import { CounterService } from 'src/counter/counter.service';
import { ClientLabelBottleModule } from 'src/client-label-bottle/client-label-bottle.module';
import { FinderClientBottleService } from './service/finder.service';
import { HttpModule } from '@nestjs/axios';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';
import { BottleSyncProcessor } from './sync/bottle-sync-processor.service';
import { BullModule } from '@nestjs/bull';

@Module({
  imports: [
    BottleLabelModule,
    ClientLabelBottleModule,
    HttpModule,
    PaginationModule,
    BullModule.registerQueue({ name: 'bottle-sync' }),
  ],
  controllers: [
    ClientBottleController
  ],
  providers: [
    ClientBottleService,
    BottleSyncService,
    CounterService,
    FinderClientBottleService,
    BottleSyncProcessor
  ],
})
export class ClientBottleModule { }
