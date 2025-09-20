import { Module } from '@nestjs/common';
import { ClientService } from './client.service';
import { ClientController } from './client.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { DatabaseModule } from '../database/database.module';
import { AuthModule } from 'src/auth/auth.module';
import { FinderClientSuperService } from './service/finder-client-super.service';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';
import { ImagesModule } from 'src/images/images.module';
import { MailModule } from 'src/mail/mail.module';

@Module({
  imports: [
    PrismaModule,
    DatabaseModule,
    AuthModule,
    PaginationModule,
    ImagesModule,
    MailModule,
  ],
  controllers: [ClientController],
  providers: [ClientService, FinderClientSuperService],
  exports: [ClientService],
})
export class ClientModule { }