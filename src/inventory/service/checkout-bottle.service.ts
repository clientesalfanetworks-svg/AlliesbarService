import { Injectable, NotFoundException, UnprocessableEntityException } from "@nestjs/common";
import CheckoutInventoryDto from "../dto/checkout-inventory.dto";
import { TenantPrismaService } from "src/prisma/tenant-prisma.service";
import { ExceptionService } from "src/common/service/exception.service";
import { ActionType, CreateInventoryActionDto } from "src/inventory-action/dto/create-action.dto";
import { InventoryActionService } from "src/inventory-action/inventory-action.service";
import { CreateNotificationClientDto } from "src/notification-client/dto/create-notification-client.dto";
import { StatusNotification } from "@prisma/client";
import { NotificationClientService } from "src/notification-client/notification-client.service";

@Injectable()
export class CheckoutBottleService {

    constructor(
        private readonly tenantPrisma: TenantPrismaService,
        private readonly exceptionService: ExceptionService,
        private readonly inventoryActionService: InventoryActionService,
        private readonly notificationService: NotificationClientService,
    ) { }
    /**
       * Process checkout bottle
       */
    async processCheckoutBottle(
        id: number,
        clientId: number,
        userId: number,
        dto: CheckoutInventoryDto
    ): Promise<any> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);


            const stationExist = await tenantDb.typeStation.findFirst({
                where: {
                    id: dto.stationId
                }
            });

            if (!stationExist) {
                throw new NotFoundException(`Station with ID ${dto.stationId} does not exist`);
            }

            const inventoryExists = await tenantDb.inventory.findUnique({
                where: { id },
                include: { bottle: true },
            });

            if (!inventoryExists) {
                throw new NotFoundException(`Inventory with ID ${id} does not exist`);
            }

            if (
                inventoryExists.status !== ActionType.NEW &&
                inventoryExists.status !== ActionType.CHECK_IN && 
                inventoryExists.status !== ActionType.CHECK_OUT
            ) {
                throw new UnprocessableEntityException(
                    `Inventory with ID ${id} is already processed or not eligible for checkout`,
                );
            }

            // Preparar datos de actualización
            const updateData: any = {
                status: ActionType.CHECK_OUT,
                reading_type: 'MANUAL',
                id_user: userId,
                id_station: dto.stationId
            };

            // Si el frontend envía la fecha y hora, usarla para updatedAt
            // Extraer solo la fecha/hora local sin conversión a UTC
            if (dto.actionDateTime) {
                // Extraer la parte de fecha/hora sin el timezone (YYYY-MM-DDTHH:mm:ss)
                const localDateTime = dto.actionDateTime.split(/[+-]\d{2}:\d{2}$/)[0]; // Remueve el timezone
                // Convertir a Date agregando 'Z' para que lo trate como UTC literal (sin conversión)
                updateData.updatedAt = new Date(localDateTime + 'Z');
            }

            // Update the inventory as checked out
            const updatedInventory = await tenantDb.inventory.update({
                where: { id },
                data: updateData,
            });

            // Emit the event, without waiting for the response
            const actionData: CreateInventoryActionDto = {
                id_inventory: updatedInventory.id,
                id_user: userId,
                id_client: clientId,
                action_type: ActionType.CHECK_OUT,
                id_station: updatedInventory.id_station,
                reading_type: 'MANUAL',
                new_ml: inventoryExists.remainingML,
                previous_ml: inventoryExists.remainingML,
                actionDateTime: dto.actionDateTime, // Pasar la fecha/hora del cliente
            };

            this.inventoryActionService.createInventoryAction(actionData);

            const settingDb = await tenantDb.bottleConfigStation.findFirst({
                where: {
                    id_bottle_client: inventoryExists.id_bottle,
                    id_type_station: inventoryExists.id_station,
                },
            });

            if (!settingDb) {
                await tenantDb.bottleConfigStation.create({
                    data: {
                        id_bottle_client: inventoryExists.id_bottle,
                        id_type_station: inventoryExists.id_station,
                    },
                });
            }

            return {
                inventory: updatedInventory,
            };
        } catch (error) {
            // Handle unique constraint violations and other errors
            return this.exceptionService.handleException(
                error,
                'processCheckoutBottle',
                'inventory',
            );
        }
    }

    /**
* Función privada para verificar stock bajo por estación y crear notificaciones
* @param bottleId ID de la botella
* @param stationId ID de la estación
* @param clientId ID del cliente
* @param userId ID del usuario que realizó la acción
* @param actionType Tipo de acción que causó la verificación
*/
    async checkAndNotifyLowStock(
        bottleId: number,
        stationId: number,
        clientId: number,
        actionType: ActionType,
    ): Promise<void> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            // 1. Obtener información de la botella
            const bottle = await tenantDb.bottleClient.findUnique({
                where: { id: bottleId },
                select: {
                    id: true,
                    name: true,
                    brand: true,
                    category: true,
                },
            });

            if (!bottle) {
                throw new NotFoundException(
                    `Bottle ${bottleId} not found for stock verification`,
                );
                return;
            }

            // 2. Obtener información de la estación
            const station = await tenantDb.typeStation.findUnique({
                where: { id: stationId },
                select: { id: true, type: true },
            });

            if (!station) {
                throw new NotFoundException(
                    `Station ${stationId} not found for stock verification`,
                );
                return;
            }

            // 3. Contar botellas disponibles de este tipo en esta estación específica
            const currentStock = await tenantDb.inventory.count({
                where: {
                    id_bottle: bottleId,
                    id_station: stationId,
                    status: {
                        in: [ActionType.NEW, ActionType.CHECK_IN, ActionType.CHECK_OUT],
                    },
                },
            });

            // 4. Obtener la configuración de min_stock para esta botella en esta estación
            const stationConfig = await tenantDb.bottleConfigStation.findFirst({
                where: {
                    id_bottle_client: bottleId,
                    id_type_station: stationId,
                },
                select: { min_stock: true },
            });

            const minStock = stationConfig?.min_stock || 0;

            // 5. Si el stock actual está por debajo del mínimo configurado
            if (currentStock <= minStock) {
                const actionMessages = {
                    [ActionType.BROKEN]: 'broken',
                    [ActionType.COURTESY]: 'given as courtesy',
                    [ActionType.FINISHED]: 'finished',
                    [ActionType.CHECK_IN]: 'returned',
                };

                const actionDescription = actionMessages[actionType] || 'processed';

                const message =
                    `🚨 LOW STOCK: ${bottle.name} (${bottle.brand}) at ${station.type}. ` +
                    `Current stock: ${currentStock}, Minimum required: ${minStock}. ` +
                    `Last bottle ${actionDescription}.`;

                // 6. Verificar si ya existe una notificación similar reciente
                const recentNotification = await tenantDb.notificationClient.findFirst({
                    where: {
                        message: {
                            contains: `${bottle.name} (${bottle.brand}) at ${station.type}`,
                        },
                        createdAt: {
                            gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
                        },
                    },
                    orderBy: { createdAt: 'desc' },
                });

                // 7. Solo crear la notificación si no existe una reciente
                if (!recentNotification) {
                    try {
                        const notificationData: CreateNotificationClientDto = {
                            message,
                            status: StatusNotification.UNREAD,
                            createdAt: new Date().toISOString(),
                        };

                        await this.notificationService.create(notificationData, clientId);

                    } catch (notificationError) {
                        console.error(
                            `Error creating low stock notification: ${notificationError.message}`,
                        );
                    }
                }
            }
        } catch (error) {
            console.error(
                `Error checking low stock for bottle ${bottleId} at station ${stationId}: ${error.message}`,
            );
        }
    }


}