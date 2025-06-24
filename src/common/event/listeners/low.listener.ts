import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { EVENT_INVENTORY_CREATE, EVENT_LOW_CREATE } from "../constants";
import { TenantPrismaService } from "src/prisma/tenant-prisma.service";
import { LowEventDto } from "../data/lowEvent.dto";

@Injectable()
export class LowsListener {
     constructor(
            private readonly tenantPrisma: TenantPrismaService,
        ) { }

    /**
     * Handles the creation of a low triggered by an inventory action.
     */
     @OnEvent(EVENT_LOW_CREATE)
    async handleLowCreate(payload: LowEventDto) {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(payload.id_client);
            
            await tenantDb.low.create({
                data: {
                    id_inventory: payload.id_inventory,
                    id_user: payload.id_user,
                    time: new Date().toISOString().split('T')[1].slice(0, 8), // Extracting time in HH:MM:SS format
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