import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { TenantPrismaService } from "src/prisma/tenant-prisma.service";
import { LowEventDto } from "../data/lowEvent.dto";
import { EVENT_COUNTER_CREATE, EVENT_COUNTER_UPDATE } from "../constants";
import { CreateCounterEventDto, UpdateCounterEventDto } from "../data/counterEvent.dto";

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

    /**
     * Handles the event to update the counter.
     */
    @OnEvent(EVENT_COUNTER_UPDATE)
    async handleCounterUpdate(payload: UpdateCounterEventDto) {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(payload.id_client);
            
            const bottleExists = await tenantDb.bottleClient.findUnique({
                where: {
                    id: payload.id_bottle,
                },
                include: {
                    Count: true,
                }
            });

            if (!bottleExists) {
                throw new Error(`Bottle with ID ${payload.id_bottle} does not exist for client ${payload.id_client}`);
            }

            if(bottleExists.Count === null) {
                throw new Error(`Count record does not exist for bottle ID ${payload.id_bottle} for client ${payload.id_client}`);
            }

            await tenantDb.count.update({
                where: {
                    id: bottleExists.Count.id,
                },
                data: {
                    number_bottles: payload.number_bottles,
                    status: "IN_STOCK"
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