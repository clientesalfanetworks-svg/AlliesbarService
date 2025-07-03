import { Injectable } from '@nestjs/common';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { CreateInventoryLabelDto } from './dto/create-inventory-label.dto';

@Injectable()
export class InventoryLabelService {
    constructor(
                private readonly tenantPrisma: TenantPrismaService,
    ){}
    

  /**
   * Handles the creation of inventory labels.
   * @param data - The data for creating an inventory label.
   * @param id_client - The ID of the client.
   */
  async createInventoryLabel(data: CreateInventoryLabelDto, id_client: number) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(id_client);
      
      const inventoryLabel = await tenantDb.inventoryLabel.create({
        data: {
          QR: `${data.id_inventory}`,
          id_inventory: data.id_inventory,
        },
      });

      return inventoryLabel;
    } catch (error) {
      console.error('Error creating inventory label:', error);
      throw error;
    }
  }

}
