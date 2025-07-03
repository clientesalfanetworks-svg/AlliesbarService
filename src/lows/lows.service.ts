import { Injectable } from '@nestjs/common';
import { CreateLowDto } from './dto/create-low.dto';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';

@Injectable()
export class LowsService {
      constructor(
            private readonly tenantPrisma: TenantPrismaService,
        ) { }

    /**
     * Handles the creation of a low triggered by an inventory action.
     */
    async createLow(data: CreateLowDto) {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(data.id_client);
            
            await tenantDb.low.create({
                data: {
                    id_inventory: data.id_inventory,
                    id_user: data.id_user,
                    time: new Date().toISOString().split('T')[1].slice(0, 8), // Extracting time in HH:MM:SS format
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
