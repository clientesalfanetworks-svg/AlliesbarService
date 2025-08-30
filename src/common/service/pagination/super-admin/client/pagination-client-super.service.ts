import { Injectable } from '@nestjs/common';
import { PaginatedResponse } from '../../../interfaces/pagination-service';
import { PaginationService } from '../../pagination.service';
import { FilterClientDto } from 'src/client/dto/filter-client.dto';

@Injectable()
export class PaginationClientSuperService {
  constructor(private readonly paginationService: PaginationService) {}

  async paginateClients<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterClientDto;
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

      return await this.paginationService.paginateEntity<T>({
        prisma,
        entity: 'client',
        page,
        limit,
        filters,
        include: {
          super: true,
        },
        orderBy: {
          cretedAt: 'desc',
        },
        activatePaginated,
        buildWhereClause: (filters) => this.buildClientWhereClause(filters),
      });
    } catch (error) {
      console.error('Error paginating clients:', error);
      throw new Error(`Error paginating clients: ${error.message}`);
    }
  }

  private buildClientWhereClause(filters?: FilterClientDto): any {
    const whereClause: any = {};

    if (!filters) return whereClause;

    if (filters.name) {
      whereClause.name = { contains: filters.name }; 
    }

    if (filters.email) {
      whereClause.email = { contains: filters.email };
    }

    if (filters.city) {
      whereClause.city = { contains: filters.city }; 
    }

    if (filters.status) {
      whereClause.db_status = filters.status;
    }

    if (filters.search && filters.search.trim() !== '') {
      const searchTerm = filters.search.trim();
      whereClause.OR = [
        { name: { contains: searchTerm } },
        { email: { contains: searchTerm } },
        { city: { contains: searchTerm } },
        { whatsapp: { contains: searchTerm } },
        { license: { contains: searchTerm } },
      ];
    }

    return whereClause;
  }
}