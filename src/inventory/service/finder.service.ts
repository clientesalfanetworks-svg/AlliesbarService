import { Injectable, Logger } from "@nestjs/common";
import { PaginationInventoryService } from "src/common/service/pagination/client/inventory/paginate-inventory.service";
import { FilterInventoryDto } from "../dto/filter-inventory.dto";
import { PaginatedResponse } from "src/common/service/interfaces/pagination-service";
import { TenantPrismaService } from "src/prisma/tenant-prisma.service";
import { QrcodeService } from "src/common/service/qrcode.service";

@Injectable()
export class FinderInventoryService {
    private readonly logger = new Logger(FinderInventoryService.name);

    constructor(
        private readonly tenantPrisma: TenantPrismaService,
        private paginate: PaginationInventoryService,
        private qrcodeService: QrcodeService
    ) { }

    async findAllPaginated(
        clientId: number,
        page: number = 1,
        limit: number = 10,
        filters: FilterInventoryDto = {},
        activatePaginated: boolean = true
    ): Promise<PaginatedResponse<any>> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            // Obtener los datos paginados usando el servicio existente
            const paginatedResult = await this.paginate.paginateInventory({
                prisma: tenantDb,
                page,
                limit,
                filters,
                activatePaginated
            });

            // Transformar los QR codes a base64 para todos los items
            await this.transformQRCodes(paginatedResult.items);

            // Transformar también los QR codes de las páginas siguientes si existen
            if (paginatedResult.nextPages && paginatedResult.nextPages.length > 0) {
                for (const page of paginatedResult.nextPages) {
                    await this.transformQRCodes(page.items);
                }
            }

            return paginatedResult;
        } catch (error) {
            this.logger.error(`Error al obtener inventario paginado: ${error.message}`);
            throw error;
        }
    }

    /**
     * Transforma los códigos QR de un array de items a formato base64
     */
    private async transformQRCodes(items: any[]): Promise<void> {
        try {
            await Promise.all(
                items.map(async (item) => {
                    try {
                        // Generar QR en base64 con el formato requerido
                        item.QRCode = await this.qrcodeService.generateQRAsDataURL(
                            `allies-bar://inventory/${item.id}`
                        );
                    } catch (error) {
                        this.logger.error(`Error al generar QR para inventario ${item.id}: ${error.message}`);
                    }
                })
            );
        } catch (error) {
            this.logger.error(`Error al transformar códigos QR: ${error.message}`);
        }
    }
}