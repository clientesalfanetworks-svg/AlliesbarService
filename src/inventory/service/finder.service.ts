import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PaginationInventoryService } from "src/common/service/pagination/client/inventory/paginate-inventory.service";
import { FilterInventoryDto } from "../dto/filter-inventory.dto";
import { PaginatedResponse } from "src/common/service/interfaces/pagination-service";
import { TenantPrismaService } from "src/prisma/tenant-prisma.service";
import { QrcodeService } from "src/common/service/qrcode.service";
import { ExceptionService } from "src/common/service/exception.service";

@Injectable()
export class FinderInventoryService {
    private readonly logger = new Logger(FinderInventoryService.name);

    constructor(
        private readonly tenantPrisma: TenantPrismaService,
        private paginate: PaginationInventoryService,
        private qrcodeService: QrcodeService,
        private readonly exceptionService: ExceptionService,
    ) { }

    async findAllPaginated(
        clientId: number,
        page: number = 1,
        limit: number = 10,
        filters: FilterInventoryDto = {},
        activatePaginated: boolean = true,
        lowStock: boolean = false,
        goodLevel: boolean = false,
        lowLevel: boolean = false,
        criticalLevel: boolean = false,
        abandoned: boolean = false,
        sortDescending: boolean = false,
        usage: boolean = false
    ): Promise<PaginatedResponse<any>> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            // Obtener los datos paginados usando el servicio existente
            const paginatedResult = await this.paginate.paginateInventory({
                prisma: tenantDb,
                page,
                limit,
                filters,
                activatePaginated,
                lowStock,
                goodLevel,
                lowLevel,
                criticalLevel,
                abandoned,
                sortDescending,
                usage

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

    /**
      * Get inventory by ID
      */
    async getInventoryById(id: number, clientId: number): Promise<any> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            const inventory = await tenantDb.inventory.findUnique({
                where: { id },
                include: { bottle: true, station: true },
            });

            if (!inventory) {
                throw new NotFoundException(`Inventory with ID ${id} does not exist`);
            }

            const qrCodeUrl = await this.qrcodeService.generateQRAsDataURL(
                `allies-bar://inventory/${inventory.id}`,
            );

            return {
                ...inventory,
                QRCode: qrCodeUrl,
            };
        } catch (error) {
            // Handle unique constraint violations and other errors
            return this.exceptionService.handleException(
                error,
                'getInventoryById',
                'inventory',
            );
        }
    }

    /**
     * Get existing bottle by ID
     * @param id bottle id
     * @param clientId tenant client id
     * @param latestOnly if true, return only the last inserted inventory record for that bottle
     */
    async getExistingBottleById(id: number, clientId: number, latestOnly: boolean = false): Promise<any> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            const bottle = await tenantDb.bottleClient.findUnique({
                where: { id: id },
            });

            if (!bottle) {
                throw new NotFoundException(`Bottle with ID ${id} does not exist`);
            }

            // If the caller requests only the latest inserted inventory record, fetch one ordered by id desc
            let existings: any[];
            if (latestOnly) {
                const latest = await tenantDb.inventory.findFirst({
                    where: { id_bottle: id },
                    include: { bottle: true, station: true },
                    orderBy: { id: 'desc' }, // assumes higher id == later insert
                });
                existings = latest ? [latest] : [];
            } else {
                existings = await tenantDb.inventory.findMany({
                    where: { id_bottle: id },
                    include: { bottle: true, station: true },
                });
            }

            const existingsWithQR = await Promise.all(
                existings.map(async (inventory) => {
                    const qrCodeUrl = await this.qrcodeService.generateQRAsDataURL(
                        `allies-bar://inventory/${inventory.id}`,
                    );
                    return {
                        ...inventory,
                        QRCode: qrCodeUrl,
                        current_cost: Number(inventory.current_cost ?? 0).toFixed(2),
                        sale_price: Number(inventory.sale_price ?? 0).toFixed(2),
                    };
                }),
            );

            return {
                data: existingsWithQR,
            };
        } catch (error) {
            // Handle unique constraint violations and other errors
            return this.exceptionService.handleException(
                error,
                'getExistingBottleById',
                'inventory',
            );
        }
    }

    async getActionsByInventoryId(id: number, clientId: number) {
        try {
            const tentantDb = await this.tenantPrisma.getClientDbConnection(clientId);
            if (!tentantDb) {
                throw new NotFoundException('Client not found');
            }

            const inventoryDb = await tentantDb.inventory.findFirst({
                where: {
                    id,
                },
            });

            if (!inventoryDb) {
                throw new NotFoundException('Inventory not found');
            }

            const actions = await tentantDb.inventoryAction.findMany({
                where: {
                    id_inventory: id,
                },
                include: {
                    user: {
                        select: {
                            name: true,
                            lastName: true,
                            email: true,
                        },
                    },
                },
            });

            return actions;
        } catch (error) {
            return this.exceptionService.handleException(
                error,
                'getActionByInventoryId',
                'inventory',
            );
        }
    }

}