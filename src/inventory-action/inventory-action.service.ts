import { Injectable } from '@nestjs/common';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { CreateInventoryActionDto } from './dto/create-action.dto';

@Injectable()
export class InventoryActionService {
    constructor(
                private readonly tenantPrisma: TenantPrismaService,
            ) { }
    
    /**
     * Crea un registro de acción de inventario en la base de datos.
     * @param data - Objeto que contiene los datos necesarios para crear el registro de acción de inventario.
     */
    async createInventoryAction(data: CreateInventoryActionDto) {
        
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(data.id_client);
            
            // Determinar la fecha/hora a usar
            let movementDate: Date;
            let movementTime: string;
            
            if (data.actionDateTime) {
                // Si el frontend envía la fecha/hora, usar esa (sin conversión a UTC)
                const localDateTime = data.actionDateTime.split(/[+-]\d{2}:\d{2}$/)[0];
                movementDate = new Date(localDateTime + 'Z');
                // Extraer solo la hora HH:mm:ss del datetime del cliente
                movementTime = localDateTime.split('T')[1].slice(0, 8);
            } else {
                // Si no, usar la hora del servidor (comportamiento anterior)
                movementDate = new Date();
                movementTime = new Date().toISOString().split('T')[1].slice(0, 8);
            }
            
            await tenantDb.inventoryAction.create({
                data: {
                    id_inventory: data.id_inventory,
                    id_user: data.id_user,
                    action_type: data.action_type,
                    id_station: data.id_station,
                    movement_date: movementDate,
                    movement_time: movementTime,
                    reading_type: data.reading_type,
                    new_ml: data.new_ml,
                    previous_ml: data.previous_ml,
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
