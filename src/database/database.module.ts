import { Module } from '@nestjs/common';
import { DatabaseService } from './database.service'; 
import { PrismaModule } from '../prisma/prisma.module';
import { UsersModule } from 'src/user/user.module';

@Module({
  imports: [PrismaModule,UsersModule],
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class DatabaseModule {}