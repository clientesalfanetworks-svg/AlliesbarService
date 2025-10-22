import { Injectable, Logger } from '@nestjs/common';
import { PaginatedResponse } from 'src/common/service/interfaces/pagination-service';
import { PaginationService } from '../../pagination.service';
import { FilterCocktailDto } from 'src/cocktail-menu/dto/filter-cocktail.dto';

@Injectable()
export class PaginationCocktailService {
  private readonly logger = new Logger(PaginationCocktailService.name);

  constructor(private readonly paginationService: PaginationService) {}

  async paginateCocktails<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterCocktailDto;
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
        entity: 'cocktailMenu',
        page,
        limit,
        filters,
        orderBy: { id: 'desc' },
        activatePaginated: finalActivatePaginated,
        buildWhereClause: (f) => this.buildWhereClause(f),
        include: {
          DetailtCocktailBottle: {
            include: {
              bottle: {
                select: {
                  id: true,
                  name: true,
                  type: true,
                  category: true,
                },
              },
            },
          },
          DetailtCocktailSupplies: {
            include: {
              supplies: {
                select: {
                  id: true,
                  name: true,
                  type: true,
                },
              },
            },
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      return result;
    } catch (error) {
      this.logger.error('Error paginating cocktails:', error);
      throw new Error(`Error paginating cocktails: ${error.message}`);
    }
  }

  private buildWhereClause(filters?: any): any {
    const where: any = {};
    if (!filters) return where;

    if (filters.id) where.id = filters.id;
    if (filters.id_user) where.id_user = filters.id_user;
    if (filters.name) where.name = { startsWith: filters.name, mode: 'insensitive' };
    if (filters.category) where.category = filters.category;
    if (filters.status) where.status = filters.status;

    if (filters.isAlcoholic !== undefined) {
      // Accept booleans or string representations
      if (typeof filters.isAlcoholic === 'string') {
        where.isAlcoholic = filters.isAlcoholic.toLowerCase() === 'true';
      } else {
        where.isAlcoholic = !!filters.isAlcoholic;
      }
    }

    // Generic search (id or name)
    if (filters.search && filters.search.trim() !== '') {
      const s = filters.search.trim();
      const or: any[] = [{ name: { contains: s, mode: 'insensitive' } }];
      if (/^\d+$/.test(s)) {
        or.push({ id: Number(s) });
      }
      where.OR = or;
    }

    return where;
  }
}