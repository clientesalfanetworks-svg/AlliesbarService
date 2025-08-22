import { Module } from '@nestjs/common';
import { ClientBottleService } from './client-bottle.service';
import { ClientBottleController } from './client-bottle.controller';
import { BottleSyncService } from './sync/bottle-sync.service';
import { BottleLabelModule } from 'src/bottle-label/bottle-label.module';
import { CounterService } from 'src/counter/counter.service';
import { ClientLabelBottleModule } from 'src/client-label-bottle/client-label-bottle.module';
import { FinderClientBottleService } from './service/finder.service';
import { HttpModule } from '@nestjs/axios';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';

@Module({
  imports: [
    BottleLabelModule,
    ClientLabelBottleModule,
    HttpModule,
    PaginationModule
  ],
  controllers: [
    ClientBottleController
  ],
  providers: [
    ClientBottleService,
    BottleSyncService,
    CounterService,
    FinderClientBottleService
  ],
})
export class ClientBottleModule { }
