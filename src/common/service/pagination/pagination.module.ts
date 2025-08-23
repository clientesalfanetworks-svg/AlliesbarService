import { Module } from '@nestjs/common';
import { PaginationService } from './pagination.service';
import { PaginationInventoryService } from './client/inventory/paginate-inventory.service';
import { PaginationPqrService } from './pqr/paginate-pqr.service';
import { PaginationRoleService } from './role/paginate-role.service';
import { PaginationClientBottleService } from './client/bottle/paginate-client-bottle.service';
import { QrcodeService } from '../qrcode.service';
import { PaginationBottleService } from './bottle/paginate-bottle.service';
@Module({
    providers: [
        PaginationService,
        PaginationInventoryService,
        PaginationPqrService,
        PaginationClientBottleService,
        QrcodeService,
        PaginationBottleService,
        PaginationRoleService
    ],
    exports: [
        PaginationService,
        PaginationInventoryService,
        PaginationPqrService,
        PaginationClientBottleService,
        PaginationBottleService,
        PaginationRoleService
    ],
})
export class PaginationModule { }
