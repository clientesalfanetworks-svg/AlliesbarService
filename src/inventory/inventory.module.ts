import { Module } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { InventoryController } from './inventory.controller';
import { CommonModule } from 'src/common/common.module';
import { InventoryActionService } from 'src/inventory-action/inventory-action.service';
import { LowsService } from 'src/lows/lows.service';
import { InventoryLabelService } from 'src/inventory-label/inventory-label.service';
import { CounterService } from 'src/counter/counter.service';
import { FinderInventoryService } from './service/finder.service';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';
import { ImagesService } from 'src/images/images.service';
import { NotificationClientService } from 'src/notification-client/notification-client.service';
import { CheckoutBottleService } from './service/checkout-bottle.service';
import { DashboardService } from './service/dashboard.service';

@Module({
  imports: [CommonModule, PaginationModule],
  controllers: [InventoryController],
  providers: [
    InventoryService,
    InventoryActionService,
    LowsService,
    InventoryLabelService,
    CounterService,
    FinderInventoryService,
    ImagesService,
    NotificationClientService,
    CheckoutBottleService,
    DashboardService

  ],
})
export class InventoryModule {}
