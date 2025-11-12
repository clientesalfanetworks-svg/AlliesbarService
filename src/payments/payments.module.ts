import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { ConfigModule } from '@nestjs/config';
import { ClientModule } from 'src/client/client.module';
import { MailModule } from 'src/mail/mail.module';

@Module({
  imports: [
    ConfigModule.forRoot({isGlobal: true}),
    ClientModule,
    MailModule,
  ],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
  ],
})
export class PaymentsModule { }
