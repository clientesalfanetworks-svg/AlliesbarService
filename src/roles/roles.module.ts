import { Module } from '@nestjs/common';
import { RolesService } from './roles.service';
import { RolesController } from './roles.controller';
import { ExceptionService } from 'src/common/service/exception.service';
import { FinderRoleService } from './service/finder-roles.service';
import { PaginationRoleService } from 'src/common/service/pagination/role/paginate-role.service';
import { PaginationModule } from 'src/common/service/pagination/pagination.module';

@Module({
  controllers: [RolesController],
  providers: [RolesService, ExceptionService, FinderRoleService, PaginationRoleService],
  imports: [PaginationModule],
})
export class RolesModule { }
