import { Module } from '@nestjs/common';
import { LowsService } from './lows.service';
import { LowsController } from './lows.controller';

@Module({
  controllers: [LowsController],
  providers: [LowsService],
})
export class LowsModule {}
