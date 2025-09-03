import { Module } from '@nestjs/common';
import { EventService } from './event.service';
import { EventController } from './event.controller';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';

@Module({
  imports: [PaginationModule],
  controllers: [EventController],
  providers: [EventService],
})
export class EventModule {}
