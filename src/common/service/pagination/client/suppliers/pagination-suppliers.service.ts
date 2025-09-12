import { Injectable, Logger } from '@nestjs/common';
import { PaginatedResponse } from 'src/common/service/interfaces/pagination-service';
import { PaginationService } from '../../pagination.service';
import { FilterSupplierDto } from 'src/suppliers/dto/filter-supplier.dto';
import { count } from 'console';

@Injectable()
export class PaginationSuppliersService {
  private readonly logger = new Logger(PaginationSuppliersService.name);

  constructor(private readonly paginationService: PaginationService) { }

  async paginateSuppliers<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterSupplierDto;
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
        entity: 'suppliers',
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
        },
      });

      return result;
    } catch (error) {
      this.logger.error('Error paginating suppliers:', error);
      throw new Error(`Error paginating suppliers: ${error.message}`);
    }
  }

  private buildWhereClause(filters?: FilterSupplierDto): any {
    const where: any = {};
    if (!filters) return where;

    if (filters.id) where.id = filters.id;
    if (filters.id_user) where.id_user = filters.id_user;
    if (filters.name) where.name = { startsWith: filters.name, mode: 'insensitive' };
    if (filters.person_contact) where.person_contact = { startsWith: filters.person_contact, mode: 'insensitive' };
    if (filters.city) where.city = { startsWith: filters.city, mode: 'insensitive' };
    if (filters.country) where.country = { startsWith: filters.country, mode: 'insensitive' };

    if (filters.search && filters.search.trim() !== '') {
      const s = filters.search.trim();
      const or: any[] = [
        { name: { startsWith: s } },
        { person_contact: { startsWith: s } },
        { city: { startsWith: s } },
        { email: { startsWith: s } },
        { country: { startsWith: s } },
      ];
      // if search is numeric, also try matching global_id or id
      if (/^\d+$/.test(s)) {
        or.push({ id: Number(s) });
      }
      where.OR = or;
    }

    return where;
  }
}