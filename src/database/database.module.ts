import { Module } from '@nestjs/common';
import { DatabaseService } from './database.service'; 
import { PrismaModule } from '../prisma/prisma.module';
import { UsersModule } from 'src/user/user.module';
import { PermissionsService } from 'src/auth/permisssions.service';
import { DiscoveryService } from '@nestjs/core';
import { MailModule } from 'src/mail/mail.module';

@Module({
  imports: [PrismaModule,UsersModule, MailModule],
  providers: [DatabaseService, PermissionsService, DiscoveryService],
  exports: [DatabaseService],
})
export class DatabaseModule {}