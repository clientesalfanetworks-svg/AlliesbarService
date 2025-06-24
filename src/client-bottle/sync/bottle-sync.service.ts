import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantPrismaService } from '../../prisma/tenant-prisma.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EVENT_COUNTER_CREATE } from 'src/common/event/constants';
import { CreateCounterEventDto } from 'src/common/event/data/counterEvent.dto';

@Injectable()
export class BottleSyncService {
    private readonly logger = new Logger(BottleSyncService.name);

    constructor(
        private prisma: PrismaService,
        private tenantPrisma: TenantPrismaService,
        private readonly eventEmitter: EventEmitter2
    ) { }

    /**
     * Sincroniza botellas del catálogo global a la base de datos del cliente
     * @param clientId ID del cliente
     * @param options Opciones de sincronización
     */
    async syncBottlesToClient(clientId: number, userId: number, options?: { onlyActive?: boolean, selectedIds?: number[] }) {
        try {
            // 1. Obtener la conexión a la base de datos del cliente
            const client = await this.prisma.client.findUnique({
                where: { id: clientId },
                select: { url_db: true },
            });

            if (!client?.url_db) {
                return { message: `Cliente con ID ${clientId} no encontrado o sin base de datos`, status: 404 };
            }

            const tenantDb = await this.tenantPrisma.getTenantConnection(client.url_db as string, clientId);

            // 2. Determinar qué botellas sincronizar
            let whereClause: any = {};

            // Filtrar por botellas activas si se especifica
            if (options?.onlyActive) {
                whereClause.is_active = true;
            }

            // Filtrar por IDs específicos si se proporcionan
            if (options?.selectedIds && options.selectedIds.length > 0) {
                whereClause.id = { in: options.selectedIds };
            }

            // 3. Obtener las botellas globales a sincronizar
            const globalBottles = await this.prisma.bottle.findMany({
                where: whereClause,
            });

            // 4. Obtener las botellas actuales del cliente que tienen relación con las globales
            const clientBottles = await tenantDb.bottleClient.findMany({
                where: {
                    global_id: {
                        in: globalBottles.map(bottle => bottle.id)
                    },
                },
            });

            // 5. Crear mapeo para referencia rápida
            const clientBottleMap = new Map();
            clientBottles.forEach(bottle => {
                clientBottleMap.set(bottle.global_id, bottle);
            });

            // 6. Procesar cada botella global
            const results = {
                created: 0,
                updated: 0,
                unchanged: 0,
                failed: 0,
            };

            for (const globalBottle of globalBottles) {
                try {
                    const clientBottle = clientBottleMap.get(globalBottle.id);
                    if (!clientBottle) {
                        // La botella no existe en el cliente, crear nueva
                       const newBottle = await tenantDb.bottleClient.create({
                            data: {
                                name: globalBottle.name,
                                type: globalBottle.type,
                                category: globalBottle.category,
                                brand: globalBottle.brand,
                                color: globalBottle.color,
                                milliliters: globalBottle.milliliters,
                                height: globalBottle.height,
                                countryOfOrigin: globalBottle.countryOfOrigin,
                                manufacture: globalBottle.manufacture,
                                barcode: globalBottle.barcode,
                                QRCode: globalBottle.QRCode,
                                productionDate: globalBottle.productionDate || new Date(globalBottle.productionDate),
                                photo: globalBottle.photo, // Asumiendo que image_url es el campo correcto
                                cost: parseFloat(globalBottle.cost.toString()),
                                container: globalBottle.container,
                                retailPrice: parseFloat(globalBottle.retailPrice.toString()),
                                id_user: userId,
                                global_id: globalBottle.id, // ID de la botella en el catálogo maestro
                            },
                        });
                        await tenantDb.bottleClient.update({
                            where: { id: newBottle.id },
                            data: { QRCode: `${newBottle.id}` }, // Actualizar QRCode con el ID de la botella
                        });
                        await tenantDb.bottleLabel.create({
                            data:{
                                QR: `${newBottle.id}`,
                                id_bottle: newBottle.id,
                            }
                        })


                        const counterEventData: CreateCounterEventDto = {
                            id_bottle: newBottle.id,
                            id_client: clientId
                        }
                        this.eventEmitter.emit(EVENT_COUNTER_CREATE, counterEventData);
                        results.created++;
                    } else {
                        // La botella existe, actualizar si es necesario
                        if (new Date(clientBottle.last_synced) < new Date(globalBottle.updatedAt)) {
                           const newBottle = await tenantDb.bottleClient.update({
                                where: { id: clientBottle.id },
                                data: {
                                    name: globalBottle.name,
                                    type: globalBottle.type,
                                    category: globalBottle.category,
                                    brand: globalBottle.brand,
                                    color: globalBottle.color,
                                    milliliters: globalBottle.milliliters,
                                    height: globalBottle.height,
                                    countryOfOrigin: globalBottle.countryOfOrigin,
                                    manufacture: globalBottle.manufacture,
                                    barcode: globalBottle.barcode,
                                    QRCode: globalBottle.QRCode,
                                    productionDate: globalBottle.productionDate || new Date(globalBottle.productionDate),
                                    photo: globalBottle.photo, // Asumiendo que image_url es el campo correcto
                                    cost: parseFloat(globalBottle.cost.toString()),
                                    container: globalBottle.container,
                                    retailPrice: parseFloat(globalBottle.retailPrice.toString()),
                                },
                            });
                            await tenantDb.bottleClient.update({
                                where: { id: newBottle.id },
                                data: { QRCode: `${newBottle.id}` },
                            });
                            results.updated++;
                        } else {
                            results.unchanged++;
                        }
                    }
                } catch (bottleError) {
                    this.logger.error(`Error al sincronizar botella ${globalBottle.id}: ${bottleError.message}`);
                    results.failed++;
                }
            }

            this.logger.log(`Sincronización completada para cliente ${clientId}: ${JSON.stringify(results)}`);
            return {
                message: 'Sincronización completada',
                results,
                status: 200,
            };
        } catch (error) {
            this.logger.error(`Error en la sincronización de botellas para cliente ${clientId}: ${error.message}`);
            throw error;
        }
    }
}