import { Module } from '@nestjs/common';
import { ClientBottleService } from './client-bottle.service';
import { ClientBottleController } from './client-bottle.controller';
import { BottleSyncService } from './sync/bottle-sync.service';
import { BottleLabelModule } from 'src/bottle-label/bottle-label.module';
import { CounterService } from 'src/counter/counter.service';
import { ClientLabelBottleModule } from 'src/client-label-bottle/client-label-bottle.module';

@Module({
  imports: [BottleLabelModule, ClientLabelBottleModule],
  controllers: [ClientBottleController],
  providers: [ClientBottleService, BottleSyncService, CounterService],
})
export class ClientBottleModule {}
