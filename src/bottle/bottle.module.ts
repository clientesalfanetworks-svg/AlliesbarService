import { Module } from '@nestjs/common';
import { BottleService } from './bottle.service';
import { BottleController } from './bottle.controller';
import { AuthModule } from 'src/auth/auth.module';
import { NotificationModule } from 'src/notification/notification.module';
import { CommonModule } from 'src/common/common.module';
import { ImagesModule } from 'src/images/images.module';
import { BottleImportService } from './service/import.service';

@Module({
  imports: [AuthModule, NotificationModule, CommonModule, ImagesModule],
  controllers: [BottleController],
  providers: [BottleService, BottleImportService],
})
export class BottleModule { }
