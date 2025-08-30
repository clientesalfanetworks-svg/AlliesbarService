import { Injectable } from '@nestjs/common';
import { PaginatedResponse } from '../../../interfaces/pagination-service';
import { PaginationService } from '../../pagination.service';
import { FilterBottleDto } from 'src/bottle/dto/filter-bottle.dto'; 

@Injectable()
export class PaginationBottleService {
  constructor(private readonly paginationService: PaginationService) {}

  async paginateBottle<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterBottleDto;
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
        entity: 'bottle',
        page,
        limit,
        filters,
        include: {
          super: {
            select: {
              id: true,
              name: true,
              username: true,
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
        activatePaginated: finalActivatePaginated,
        buildWhereClause: (f) => this.buildBottleWhereClause(f),
      });
    } catch (error) {
      console.error('Error paginating bottles:', error);
      throw new Error(`Error paginating bottles: ${error.message}`);
    }
  }

  private buildBottleWhereClause(filters?: FilterBottleDto): any {
    const where: any = {};
    if (!filters) return where;

    if (filters.id) where.id = filters.id;
    if (filters.id_super) where.id_super = filters.id_super;
    if (filters.brand) where.brand = filters.brand;
    if (filters.type) where.type = filters.type;
    if (filters.category) where.category = filters.category;
    if (filters.color) where.color = filters.color;

    // Search behavior compatible con MySQL: use startsWith / equals
    if (filters.search && filters.search.trim() !== '') {
      const s = filters.search.trim();
      where.OR = [
        { name: { startsWith: s } },
        { brand: { startsWith: s } },
        { barcode: { startsWith: s } },
      ];
    }

    return where;
  }
}