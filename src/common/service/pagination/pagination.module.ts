import { Module } from '@nestjs/common';
import { PaginationService } from './pagination.service';
import { PaginationInventoryService } from './inventory/paginate-inventory.service';
import { QrcodeService } from '../qrcode.service';
@Module({
    providers: [
        PaginationService,
        PaginationInventoryService,
    ],
    exports: [
        PaginationService,
        PaginationInventoryService
    ],
})
export class PaginationModule { }
