import { Injectable } from '@nestjs/common';
import { PaginatedResponse } from '../../../interfaces/pagination-service';
import { PaginationService } from '../../pagination.service';
import { FilterPhysicalInventoryDto } from 'src/physical-inventory/dto/filter-physical-inventory.dto';

@Injectable()
export class PaginationPhysicalInventoryService {
  constructor(private readonly paginationService: PaginationService) {}

  async paginatePhysicalInventory<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterPhysicalInventoryDto;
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

      const result = await this.paginationService.paginateEntity<T>({
        prisma,
        entity: 'physicalInventory',
        page,
        limit,
        filters,
        include: {
          bottle: true,
          user: {
            select: {
              id: true,
              name: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: { id: 'desc' },
        activatePaginated: finalActivatePaginated,
        buildWhereClause: (filters) => this.buildWhereClause(filters),
        getAdditionalStats: async () => {
          const totalRecords = await prisma.physicalInventory.count();
          const totalQuantity = await prisma.physicalInventory.aggregate({
            _sum: { quantity: true },
          });
          const totalCost = await prisma.physicalInventory.aggregate({
            _sum: { cost: true },
          });

          return {
            totalRecords,
            totalQuantity: totalQuantity._sum.quantity || 0,
            totalCost: totalCost._sum.cost || 0,
          };
        },
      });

      return result;
    } catch (error) {
      console.error('Error paginating physical inventory:', error);
      throw new Error(`Error paginating physical inventory: ${error.message}`);
    }
  }

  private buildWhereClause(filters?: FilterPhysicalInventoryDto): any {
    const whereClause: any = {};

    if (!filters) return whereClause;

    if (filters.id) {
      whereClause.id = filters.id;
    }

    if (filters.id_user) {
      whereClause.id_user = filters.id_user;
    }

    if (filters.id_bottle) {
      whereClause.id_bottle = filters.id_bottle;
    }

    // Filter by bottle category
    if (filters.category) {
      const categoryUpper = filters.category.toUpperCase();
      
      // Si la categoría es LIQUOR, traer todo EXCEPTO Beer, Wine y Supplies
      if (categoryUpper === 'LIQUOR') {
        whereClause.bottle = {
          ...whereClause.bottle,
          category: {
            notIn: ['BEER', 'WINE', 'SUPPLIES']
          }
        };
      } else {
        // Para otras categorías, filtrar normalmente
        whereClause.bottle = {
          ...whereClause.bottle,
          category: filters.category
        };
      }
    }

    // Filter by bottle type
    if (filters.type) {
      whereClause.bottle = {
        ...whereClause.bottle,
        type: filters.type
      };
    }

    // Date range filter
    if (filters.date_from) {
      const startDate = new Date(filters.date_from);
      if (!isNaN(startDate.getTime())) {
        if (filters.date_to) {
          const endDate = new Date(filters.date_to);
          if (!isNaN(endDate.getTime())) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);

            if (end < start) {
              const tmp = new Date(start);
              start.setTime(end.getTime());
              end.setTime(tmp.getTime());
            }

            whereClause.date = { gte: start, lte: end };
          } else {
            whereClause.date = startDate;
          }
        } else {
          whereClause.date = startDate;
        }
      }
    }

    // Search filter (bottle name, user name, or user email)
    if (filters.search && filters.search.trim() !== '') {
      const searchTerm = filters.search.trim();

      whereClause.OR = [
        { bottle: { name: { contains: searchTerm } } },
        { bottle: { brand: { contains: searchTerm } } },
        { user: { name: { contains: searchTerm } } },
        { user: { lastName: { contains: searchTerm } } },
        { user: { email: { contains: searchTerm } } },
      ];
    }

    return whereClause;
  }
}
