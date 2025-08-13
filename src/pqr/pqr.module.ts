import { Module } from '@nestjs/common';
import { PqrService } from './pqr.service';
import { PqrController } from './pqr.controller';
import { AuthModule } from 'src/auth/auth.module';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';

@Module({
  imports: [AuthModule, PaginationModule],
  controllers: [PqrController],
  providers: [PqrService],
})
export class PqrModule {}
