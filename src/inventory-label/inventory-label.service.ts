import { Injectable } from '@nestjs/common';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { CreateInventoryLabelDto } from './dto/create-inventory-label.dto';
import { QrcodeService } from 'src/common/service/qrcode.service';
import { FilterInventoryLabelDto } from './dto/filter-inventory-label.dto';

@Injectable()
export class InventoryLabelService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private readonly qrcodeService: QrcodeService

  ) { }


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

  async findAll(clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.inventoryLabel.findMany({
        include: {
          inventory: {
            include: {
              bottle: {
                select: {
                  category: true,
                  brand: true,
                }
              }, // Include related bottle information
              station: {
                select: {
                  type: true,
                }
              }
            },
          }, // Include related inventory information
        },
      });
      if (!response || response.length === 0) {
        return { message: 'No inventory labels found', status: 404 };
      }

      const inventoryWithQR = await Promise.all(response.map(async (inventory) => {
        const qrCodeUrl = await this.qrcodeService.generateQRAsDataURL(`allies-bar://bottles/${inventory.QR}`);
        return {
          id: inventory.id,
          QR: qrCodeUrl,
          inventory: inventory.inventory,
        };
      }));
      return inventoryWithQR;
    } catch (error) {
      console.error('Error fetching inventory labels:', error);
      throw new Error('Failed to fetch inventory labels');
    }
  }

  async findOne(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.inventoryLabel.findFirst({
        where: { id_inventory: id },
        include: {
          inventory: {
            include: {
              bottle: {
                select: {
                  category: true,
                  brand: true,
                }
              }, // Include related bottle information
              station: {
                select: {
                  type: true,
                }
              }
            },
          }, // Include related inventory information
        },
      });
      if (!response) {
        return { message: `Inventory label with ID ${id} not found`, status: 404 };
      }

      const qrCodeUrl = await this.qrcodeService.generateQRAsDataURL(`allies-bar://bottles/${response.QR}`);
      return {
        id: response.id,
        QR: qrCodeUrl,
        inventory: response.inventory,
      };
    } catch (error) {
      console.error('Error fetching inventory label:', error);
      throw new Error('Failed to fetch inventory label');
    }
  }

  async findByFilters(filters: FilterInventoryLabelDto, clientId: number): Promise<any[]> {
    const { date, stationId, bottleBrand, bottleCategory } = filters;
    const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

    // Construir el filtro para Prisma
    const where: any = {};

    if (date) {
      where.inventory = { discharge_date: new Date(date) };
    }
    if (stationId) {
      where.inventory = { ...(where.inventory || {}), id_station: stationId };
    }
    if (bottleBrand) {
      where.inventory = {
        ...(where.inventory || {}),
        bottle: { brand: bottleBrand }
      };
    }
    if (bottleCategory) {
      where.inventory = {
        ...(where.inventory || {}),
        bottle: { ...(where.inventory?.bottle || {}), category: bottleCategory }
      };
    }

    const labels = await tenantDb.inventoryLabel.findMany({
      where,
      include: {
        inventory: {
          include: {
            bottle: { select: { category: true, brand: true } },
            station: { select: { type: true } }
          }
        }
      }
    });

    // Generar QR dinámico si lo necesitas
    return await Promise.all(labels.map(async (label) => ({
      id: label.id,
      QR: await this.qrcodeService.generateQRAsDataURL(`allies-bar://bottles/${label.QR}`),
      inventory: label.inventory,
    })));
  }

}
