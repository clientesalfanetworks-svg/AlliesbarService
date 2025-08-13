import { Module } from '@nestjs/common';
import { PaginationService } from './pagination.service';
import { PaginationInventoryService } from './inventory/paginate-inventory.service';
import { PaginationPqrService } from './pqr/paginate-pqr.service';
@Module({
    providers: [
        PaginationService,
        PaginationInventoryService,
        PaginationPqrService
    ],
    exports: [
        PaginationService,
        PaginationInventoryService,
        PaginationPqrService
    ],
})
export class PaginationModule { }
