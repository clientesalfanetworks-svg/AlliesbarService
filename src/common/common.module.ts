import { Module } from '@nestjs/common';
import { ExceptionService } from './service/exception.service'; 
import { QrcodeService } from './service/qrcode.service';
import { CounterListener } from './event/listeners/counter.lintener';

@Module({
  providers: [ExceptionService, QrcodeService, CounterListener],
  exports: [ExceptionService, QrcodeService, CounterListener],
})
export class CommonModule {}