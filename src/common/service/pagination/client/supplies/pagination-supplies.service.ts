import { Injectable, Logger } from '@nestjs/common';
import { PaginatedResponse } from 'src/common/service/interfaces/pagination-service';
import { PaginationService } from '../../pagination.service';
import { FilterSupplyDto } from 'src/supplies/dto/filter-supply.dto';

@Injectable()
export class PaginationSuppliesService {
  private readonly logger = new Logger(PaginationSuppliesService.name);

  constructor(private readonly paginationService: PaginationService) {}

  async paginateSupplies<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterSupplyDto;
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
        entity: 'supplies',
        page,
        limit,
        filters,
        orderBy: { id: 'desc' },
        activatePaginated: finalActivatePaginated,
        buildWhereClause: (f) => this.buildWhereClause(f),
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          DetailtCocktailSupplies: {
            include: {
              cocktailMenu: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });

      return result;
    } catch (error) {
      this.logger.error('Error paginating supplies:', error);
      throw new Error(`Error paginating supplies: ${error.message}`);
    }
  }

  private buildWhereClause(filters?: FilterSupplyDto): any {
    const where: any = {};
    if (!filters) return where;

    if (filters.id) where.id = filters.id;
    if (filters.id_user) where.id_user = filters.id_user;
    if (filters.name) where.name = { startsWith: filters.name, mode: 'insensitive' };
    if (filters.type) where.type = filters.type;

    // expiration date range support (expect ISO date strings in DTO)
    if (filters.expiration_date_from || filters.expiration_date_to) {
      where.expiration_date = {};
      if (filters.expiration_date_from) {
        where.expiration_date.gte = new Date(filters.expiration_date_from);
      }
      if (filters.expiration_date_to) {
        where.expiration_date.lte = new Date(filters.expiration_date_to);
      }
    }

    if (filters.search && filters.search.trim() !== '') {
      const s = filters.search.trim();
      const or: any[] = [
        { name: { startsWith: s, mode: 'insensitive' } },
      ];
      if (/^\d+$/.test(s)) {
        or.push({ id: Number(s) });
      }
      where.OR = or;
    }

    return where;
  }
}