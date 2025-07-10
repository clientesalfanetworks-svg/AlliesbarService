import { Module } from '@nestjs/common';
import { ExceptionService } from './service/exception.service'; 
import { QrcodeService } from './service/qrcode.service';
import { ImageService } from './service/image.service';

@Module({
  providers: [ExceptionService, QrcodeService, ImageService],
  exports: [ExceptionService, QrcodeService, ImageService],
})
export class CommonModule {}