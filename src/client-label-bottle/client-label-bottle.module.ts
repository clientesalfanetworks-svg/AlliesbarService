import { Module } from '@nestjs/common';
import { ClientLabelBottleService } from './client-label-bottle.service';
import { ClientLabelBottleController } from './client-label-bottle.controller';
import { CommonModule } from 'src/common/common.module';

@Module({
  imports: [CommonModule],
  controllers: [ClientLabelBottleController],
  providers: [ClientLabelBottleService],
  exports: [ClientLabelBottleService],
})
export class ClientLabelBottleModule {}
