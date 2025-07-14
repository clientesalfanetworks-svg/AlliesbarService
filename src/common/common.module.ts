import { Module } from '@nestjs/common';
import { ExceptionService } from './service/exception.service'; 
import { QrcodeService } from './service/qrcode.service';


@Module({
  providers: [ExceptionService, QrcodeService],
  exports: [ExceptionService, QrcodeService],
})
export class CommonModule {}