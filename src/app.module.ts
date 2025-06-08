import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { DatabaseModule } from './database/database.module';
import { ClientModule } from './client/client.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './user/user.module'; 
import { SuperUserModule } from './super-user/super-user.module';

@Module({
  imports: [PrismaModule, DatabaseModule, ClientModule, AuthModule, UsersModule, SuperUserModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
