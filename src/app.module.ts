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

@Module({
  imports: [PrismaModule, DatabaseModule, ClientModule, AuthModule, UsersModule, SuperUserModule, BottleModule, ClientBottleModule, NotificationModule],
})
export class AppModule { }
