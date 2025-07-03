import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { DatabaseModule } from './database/database.module';
import { ClientModule } from './client/client.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './user/user.module';
import { SuperUserModule } from './super-user/super-user.module';
import { BottleModule } from './bottle/bottle.module';
import { ClientBottleModule } from './client-bottle/client-bottle.module';
import { NotificationModule } from './notification/notification.module';
import { QrcodeService } from './common/service/qrcode.service';
import { CommonModule } from './common/common.module';
import { BottleLabelModule } from './bottle-label/bottle-label.module';
import { StationModule } from './station/station.module';
import { InventoryModule } from './inventory/inventory.module';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { APP_FILTER } from '@nestjs/core';
import { CriticalExceptionFilter } from './common/filter/critical-exception.filter';
import { InventoryActionModule } from './inventory-action/inventory-action.module';
import { LowsModule } from './lows/lows.module';
import { CounterModule } from './counter/counter.module';
import { InventoryLabelModule } from './inventory-label/inventory-label.module';

@Module({
  imports: [PrismaModule, DatabaseModule, EventEmitterModule.forRoot({
    maxListeners: 1,
    ignoreErrors: false
  }), ClientModule, AuthModule, UsersModule, SuperUserModule, BottleModule, ClientBottleModule, NotificationModule, CommonModule, BottleLabelModule, StationModule, InventoryModule, InventoryActionModule, LowsModule, CounterModule, InventoryLabelModule,],
  providers: [QrcodeService, {
    provide: APP_FILTER,
    useClass: CriticalExceptionFilter,
  }],
})
export class AppModule { }
