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
import { APP_FILTER } from '@nestjs/core';
import { CriticalExceptionFilter } from './common/filter/critical-exception.filter';
import { InventoryActionModule } from './inventory-action/inventory-action.module';
import { LowsModule } from './lows/lows.module';
import { CounterModule } from './counter/counter.module';
import { InventoryLabelModule } from './inventory-label/inventory-label.module';
import { WebAuthnCredentialModule } from './web-authn-credential/web-authn-credential.module';
import { NotificationClientModule } from './notification-client/notification-client.module';
import { ClientLabelBottleModule } from './client-label-bottle/client-label-bottle.module';
import { ImagesModule } from './images/images.module';
import { RolesModule } from './roles/roles.module';
import { CustomersModule } from './customers/customers.module';
import { PqrModule } from './pqr/pqr.module';
import { MailModule } from './mail/mail.module';
import { BullModule } from '@nestjs/bull';
import { EventModule } from './event/event.module';
import { ConfigurationModule } from './configuration/configuration.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { ChatBotModule } from './chat-bot/chat-bot.module';
import { CocktailMenuModule } from './cocktail-menu/cocktail-menu.module';
import { SuppliesModule } from './supplies/supplies.module';
import { PointSaleModule } from './point-sale/point-sale.module';
import { PaymentsModule } from './payments/payments.module';
import { PhysicalInventoryModule } from './physical-inventory/physical-inventory.module';

@Module({
  imports: [
    PrismaModule,
    DatabaseModule,
    ClientModule,
    AuthModule,
    UsersModule,
    SuperUserModule,
    BottleModule,
    ClientBottleModule,
    NotificationModule,
    CommonModule,
    BottleLabelModule,
    StationModule,
    InventoryModule,
    InventoryActionModule,
    LowsModule,
    CounterModule,
    InventoryLabelModule,
    WebAuthnCredentialModule,
    NotificationClientModule,
    ClientLabelBottleModule,
    ImagesModule,
    RolesModule,
    CustomersModule,
    PqrModule,
    MailModule,
    // Configuración global de Bull
    BullModule.forRoot({
      redis: {
        host: 'localhost',
        port: 6379,
      },
    }),
    EventModule,
    ConfigurationModule,
    SuppliersModule,
    ChatBotModule,
    CocktailMenuModule,
    SuppliesModule,
    PointSaleModule,
    PaymentsModule,
    PhysicalInventoryModule,
  ],
  providers: [
    QrcodeService,
    {
      provide: APP_FILTER,
      useClass: CriticalExceptionFilter,
    },
  ],
})
export class AppModule {}