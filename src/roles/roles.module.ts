import { Module } from '@nestjs/common';
import { RolesService } from './roles.service';
import { RolesController } from './roles.controller';
import { ExceptionService } from 'src/common/service/exception.service';

@Module({
  controllers: [RolesController],
  providers: [RolesService, ExceptionService],
})
export class RolesModule {}
