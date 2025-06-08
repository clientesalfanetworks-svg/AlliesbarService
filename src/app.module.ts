import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { DatabaseModule } from './database/database.module';
import { ClientModule } from './client/client.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './user/user.module'; 

@Module({
  imports: [PrismaModule, DatabaseModule, ClientModule, AuthModule, UsersModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
