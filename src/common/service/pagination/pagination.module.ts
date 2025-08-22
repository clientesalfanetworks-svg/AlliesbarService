import { Module } from '@nestjs/common';
import { PaginationService } from './pagination.service';
import { PaginationInventoryService } from './client/inventory/paginate-inventory.service';
import { PaginationPqrService } from './pqr/paginate-pqr.service';
import { PaginationClientBottleService } from './client/bottle/paginate-client-bottle.service';
import { QrcodeService } from '../qrcode.service';
@Module({
    providers: [
        PaginationService,
        PaginationInventoryService,
        PaginationPqrService,
        PaginationClientBottleService,
        QrcodeService,
    ],
    exports: [
        PaginationService,
        PaginationInventoryService,
        PaginationPqrService,
        PaginationClientBottleService,
    ],
})
export class PaginationModule { }
