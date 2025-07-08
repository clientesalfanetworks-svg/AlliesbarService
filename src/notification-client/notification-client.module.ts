import { Module } from '@nestjs/common';
import { NotificationClientService } from './notification-client.service';
import { NotificationClientController } from './notification-client.controller';

@Module({
  controllers: [NotificationClientController],
  providers: [NotificationClientService],
})
export class NotificationClientModule {}
