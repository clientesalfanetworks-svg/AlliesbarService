import { Module } from '@nestjs/common';
import { PaginationService } from './pagination.service';
import { PaginationInventoryService } from './client/inventory/paginate-inventory.service';
import { PaginationPqrService } from './super-admin/pqr/paginate-pqr.service';
import { PaginationRoleService } from './role/paginate-role.service';
import { PaginationClientBottleService } from './client/bottle/paginate-client-bottle.service';
import { QrcodeService } from '../qrcode.service';
import { PaginationBottleService } from './super-admin/bottle/paginate-bottle.service';
import { PaginationClientSuperService } from './super-admin/client/pagination-client-super.service';
import { PaginationStationService } from './client/station/paginate-station.service';
import { PaginationEventService } from './client/event/pagiante-event.service';
import { PaginationSuppliersService } from './client/suppliers/pagination-suppliers.service';
import { LowStockService } from './client/inventory/low-stock.service';
import { BottleLevelService } from './client/inventory/level-filter.service';
import { PaginationSuppliesService } from './client/supplies/pagination-supplies.service';
import { PaginationCocktailService } from './client/cocktail-menu/pagination-cocktail.service';
import { PaginationPointSaleService } from './client/point-sale/paginate-poitn-sale.service';
import { PaginationPhysicalInventoryService } from './client/physical-inventory/pagination-physical-inventory.service';
@Module({
    providers: [
        PaginationService,
        PaginationInventoryService,
        PaginationPqrService,
        PaginationClientBottleService,
        QrcodeService,
        PaginationBottleService,
        PaginationRoleService,
        PaginationClientSuperService,
        PaginationStationService,
        PaginationSuppliersService,
        PaginationEventService,
        PaginationSuppliesService,
        PaginationCocktailService,
        PaginationPointSaleService,
        PaginationPhysicalInventoryService,
        LowStockService,
        BottleLevelService
    ],
    exports: [
        PaginationService,
        PaginationInventoryService,
        PaginationPqrService,
        PaginationClientBottleService,
        PaginationBottleService,
        PaginationRoleService,
        PaginationClientSuperService,
        PaginationStationService,
        PaginationSuppliersService,
        PaginationEventService,
        PaginationSuppliesService,
        PaginationCocktailService,
        PaginationPointSaleService,
        PaginationPhysicalInventoryService
    ],
})
export class PaginationModule { }
