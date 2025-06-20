import { Module } from '@nestjs/common';
import { BottleLabelService } from './bottle-label.service';
import { BottleLabelController } from './bottle-label.controller';
import { CommonModule } from 'src/common/common.module';

@Module({
  imports: [CommonModule],
  controllers: [BottleLabelController],
  providers: [BottleLabelService],
  exports: [BottleLabelService],
})
export class BottleLabelModule {}
