import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { EVENT_INVENTORY_CREATE } from "../constants";
import { TenantPrismaService } from "src/prisma/tenant-prisma.service";
import { ActionEventDto } from "../data/actionEvent.dto";

@Injectable()
export class ActionsListener {
     constructor(
            private readonly tenantPrisma: TenantPrismaService,
        ) { }

    /**
     * Maneja el evento de creación de inventario.
     * Este método se ejecuta cuando se emite el evento EVENT_INVENTORY_CREATE.
     * @param payload - Los datos del evento que contienen la información del inventario creado.
     */
     @OnEvent(EVENT_INVENTORY_CREATE)
    async handleInventoryCreateEvent(payload: ActionEventDto) {
        
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(payload.id_client);
            
            await tenantDb.inventoryAction.create({
                data: {
                    id_inventory: payload.id_inventory,
                    id_user: payload.id_user,
                    action_type: payload.action_type,
                    id_station: payload.id_station,
                    movement_time: new Date().toISOString().split('T')[1].slice(0, 8),
                    reading_type: payload.reading_type,
                    new_ml: payload.new_ml,
                    previous_ml: payload.previous_ml,
                }
            });
            
            
        } catch (error) {
            console.error('Error details:', {
                message: error.message,
                code: error.code,
                meta: error.meta,
                payload: payload
            });
        }
    }
}