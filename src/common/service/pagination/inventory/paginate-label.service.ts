import { Injectable } from '@nestjs/common';
import { PaginatedResponse } from '../../interfaces/pagination-service';
import { PaginationService } from '../pagination.service';
import { FilterInventoryDto } from 'src/inventory/dto/filter-inventory.dto';

/**
 * Servicio de paginación para InventoryLabel (etiquetas de inventario).
 * Basado en PaginationInventoryService pero enfocado en el modelo InventoryLabel.
 */
@Injectable()
export class PaginationLabelService {
  constructor(private readonly paginationService: PaginationService) {}

  async paginateLabel<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterInventoryDto;
    activatePaginated?: boolean;
  }): Promise<PaginatedResponse<T>> {
    try {
      const {
        prisma,
        page = 1,
        limit = 10,
        filters,
        activatePaginated = true,
      } = options;

      const finalActivatePaginated =
        filters?.activatePaginated !== undefined
          ? filters.activatePaginated
          : activatePaginated;

      return await this.paginationService.paginateEntity<T>({
        prisma,
        entity: 'inventoryLabel',
        page,
        limit,
        filters,
        include: {
          inventory: {
            include: {
              bottle: {
                select: {
                  id: true,
                  name: true,
                  brand: true,
                  barcode: true,
                },
              },
              station: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
        orderBy: { id: 'desc' },
        activatePaginated: finalActivatePaginated,
        buildWhereClause: (f) => this.buildInventoryLabelWhereClause(f),
      });
    } catch (error) {
      console.error('Error paginating inventory labels:', error);
      throw new Error(`Error paginating inventory labels: ${error.message}`);
    }
  }

  /**
   * Construye la cláusula where para InventoryLabel.
   * Soporta filtros comunes: id, id_inventory (id_inventory / id_inventory), QR y search.
   */
  private buildInventoryLabelWhereClause(filters?: FilterInventoryDto): any {
    const where: any = {};
    if (!filters) return where;

    // id del label
    if ((filters as any).id) where.id = (filters as any).id;

    // id del inventario relacionado (soporta id_inventory o id_inventory)
    if ((filters as any).id_inventory) where.id_inventory = (filters as any).id_inventory;
    if ((filters as any).id_inventory === undefined && (filters as any).id_inventory === 0) {
      // noop
    }

    // QR exacto si se pasa (campo QR en InventoryLabel)
    if ((filters as any).qr) where.QR = (filters as any).qr;

    // Búsqueda: QR, inventory.barcode, inventory.bottle.brand, inventory.bottle.name
    if (filters.search && filters.search.trim() !== '') {
      const s = filters.search.trim();
      where.OR = [
        { QR: { startsWith: s } },
        { inventory: { barcode: { startsWith: s } } },
        { inventory: { bottle: { brand: { startsWith: s } } } },
        { inventory: { bottle: { name: { startsWith: s } } } },
      ];
    }

    return where;
  }
}