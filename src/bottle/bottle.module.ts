import { Module } from '@nestjs/common';
import { BottleService } from './bottle.service';
import { BottleController } from './bottle.controller';
import { AuthModule } from 'src/auth/auth.module';
import { NotificationModule } from 'src/notification/notification.module';
import { CommonModule } from 'src/common/common.module';

@Module({
  imports: [AuthModule, NotificationModule, CommonModule],
  controllers: [BottleController],
  providers: [BottleService],
})
export class BottleModule {}
