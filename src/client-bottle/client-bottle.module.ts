import { Module } from '@nestjs/common';
import { ClientBottleService } from './client-bottle.service';
import { ClientBottleController } from './client-bottle.controller';
import { BottleSyncService } from './sync/bottle-sync.service';
import { BottleLabelModule } from 'src/bottle-label/bottle-label.module';

@Module({
  imports: [BottleLabelModule],
  controllers: [ClientBottleController],
  providers: [ClientBottleService, BottleSyncService],
})
export class ClientBottleModule {}
