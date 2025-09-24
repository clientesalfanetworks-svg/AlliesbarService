import { Module } from '@nestjs/common';
import { PqrService } from './pqr.service';
import { PqrController } from './pqr.controller';
import { AuthModule } from 'src/auth/auth.module';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';
import { BottleModule } from 'src/bottle/bottle.module';
import { SuperUserModule } from 'src/super-user/super-user.module';

@Module({
  imports: [
    AuthModule,
    PaginationModule,
    BottleModule,
    SuperUserModule
  ],
  controllers: [PqrController],
  providers: [PqrService],
})
export class PqrModule { }
