import { Module } from '@nestjs/common';
import { DatabaseService } from './database.service'; 
import { PrismaModule } from '../prisma/prisma.module';
import { UsersModule } from 'src/user/user.module';
import { PermissionsService } from 'src/auth/permisssions.service';
import { DiscoveryService } from '@nestjs/core';

@Module({
  imports: [PrismaModule,UsersModule],
  providers: [DatabaseService, PermissionsService, DiscoveryService],
  exports: [DatabaseService],
})
export class DatabaseModule {}