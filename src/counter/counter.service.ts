import { BadRequestException, Injectable } from '@nestjs/common';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { CreateCounterDto } from './dto/create-counter.dto';
import {  UpdateCounterDto } from './dto/update-counter.dto';
import { StatusCount } from './enum/status';
import { CounterOperation } from './enum/operation';

@Injectable()
export class CounterService {
    constructor(
            private readonly tenantPrisma: TenantPrismaService,
        ) { }

    /**
     * Handles the creation of a counter triggered by an bottle cration event.
     */
    async createCounter(data: CreateCounterDto) {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(data.id_client);
            
            await tenantDb.count.create({
                data: {
                    id_bottle: data.id_bottle,
                    number_bottles: 0,
                    status: StatusCount.EMPTY
                }
            });
            
            
        } catch (error) {
            console.error('Error details:', {
                message: error.message,
                code: error.code,
                meta: error.meta,
                data: data
            });
        }
    }

    /**
     * Handles the event to update the counter.
     */
    async updateCounter(data: UpdateCounterDto) {
        try {
              const { id_bottle, id_client, operation, quantity_bottles } = data;
      

            const tenantDb = await this.tenantPrisma.getClientDbConnection(id_client);

            const bottleDb = await tenantDb.bottleClient.findFirst({
                where: {
                    id: data.id_bottle
                }
            });

            if (!bottleDb) {
                throw new Error(`Bottle not found for ID: ${data.id_bottle}`);
            }
            
            let counter = await tenantDb.count.findFirst({
                where: {
                    id_bottle: data.id_bottle
                }
            });

            if (!counter) {
                 // Crear contador si no existe
                counter = await tenantDb.count.create({
                    data: {
                        id_bottle: id_bottle,
                        number_bottles: 0,
                        status: 'EMPTY'
                    }
                });
            }

             let newTotal: number;
             // Ejecutar la operación
            switch (operation) {
                case CounterOperation.INCREMENT:
                    newTotal = counter.number_bottles + quantity_bottles;
                    break;
                    
                case CounterOperation.DECREMENT:
                    newTotal = Math.max(0, counter.number_bottles - quantity_bottles); // No permitir negativos
                    break;
                default:
                    throw new BadRequestException("Total of bottles can't not lower than 0");
            }


            let status = StatusCount.EMPTY;
            if (newTotal > 6) {
                status = StatusCount.IN_STOCK;
            } else if (newTotal < 6 && newTotal > 0) { // TODO : Check if this condition is correct
                status = StatusCount.LOW;
            }

            await tenantDb.count.update({
                where: {
                    id: counter.id
                },
                data: {
                    number_bottles: newTotal,
                    status: status
                }
            });


            
        } catch (error) {
            console.error('Error details:', {
                message: error.message,
                code: error.code,
                meta: error.meta,
                data: data
            });
        }
    }

}
