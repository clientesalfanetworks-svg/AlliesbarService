import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { ConfigModule } from '@nestjs/config';
import { ClientModule } from 'src/client/client.module';

@Module({
  imports: [
    ConfigModule.forRoot({isGlobal: true}),
    ClientModule,
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
})
export class PaymentsModule { }
