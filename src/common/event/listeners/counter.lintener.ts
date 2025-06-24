import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { TenantPrismaService } from "src/prisma/tenant-prisma.service";
import { LowEventDto } from "../data/lowEvent.dto";
import { EVENT_COUNTER_CREATE } from "../constants";
import { CreateCounterEventDto } from "../data/counterEvent.dto";

@Injectable()
export class CounterListener {
     constructor(
            private readonly tenantPrisma: TenantPrismaService,
        ) { }

    /**
     * Handles the creation of a counter triggered by an bottle cration event.
     */
     @OnEvent(EVENT_COUNTER_CREATE)
    async handleLowCreate(payload: CreateCounterEventDto) {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(payload.id_client);
            
            await tenantDb.count.create({
                data: {
                    id_bottle: payload.id_bottle,
                    number_bottles: 0,
                    status: "EMPTY"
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