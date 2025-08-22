import { Module } from '@nestjs/common';
import { PaginationService } from './pagination.service';
import { PaginationInventoryService } from './inventory/paginate-inventory.service';
import { PaginationPqrService } from './pqr/paginate-pqr.service';
import { PaginationRoleService } from './role/paginate-role.service';
@Module({
    providers: [
        PaginationService,
        PaginationInventoryService,
        PaginationPqrService,
        PaginationRoleService
    ],
    exports: [
        PaginationService,
        PaginationInventoryService,
        PaginationPqrService,
        PaginationRoleService
    ],
})
export class PaginationModule { }
