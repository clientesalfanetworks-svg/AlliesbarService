import { Injectable } from '@nestjs/common';
import { PaginatedResponse } from '../../interfaces/pagination-service';
import { PaginationService } from '../pagination.service';

export interface FilterPqrDto {
  id_client?: number;
  status?: string;
  upc?: string;
  search?: string;
}

@Injectable()
export class PaginationPqrService {
  constructor(private readonly paginationService: PaginationService) {}

  async paginatePqr<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterPqrDto;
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

      // Usar el servicio genérico de paginación
      return await this.paginationService.paginateEntity<T>({
        prisma,
        entity: 'pQR',
        page,
        limit,
        filters,
        include: {
          client: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
        activatePaginated,
        buildWhereClause: (filters) => this.buildPqrWhereClause(filters),
      });
    } catch (error) {
      console.error('Error paginating PQR:', error);
      throw new Error(`Error paginating PQR: ${error.message}`);
    }
  }

  private buildPqrWhereClause(filters?: FilterPqrDto): any {
    const whereClause: any = {};

    if (!filters) return whereClause;

    if (filters.id_client) {
      whereClause.id_client = filters.id_client;
    }

    if (filters.status) {
      whereClause.status = filters.status;
    }

    if (filters.upc) {
      whereClause.upc = filters.upc;
    }

    // Búsqueda general por nombre de botella, marca, etc.
    if (filters.search && filters.search.trim() !== '') {
      const searchTerm = filters.search.trim();
      whereClause.OR = [
        { bottle_name: { contains: searchTerm } },
        { bottle_brand: { contains: searchTerm } },
        { bottle_type: { contains: searchTerm } },
        { bottle_category: { contains: searchTerm } },
        { upc: { contains: searchTerm } },
      ];
    }

    return whereClause;
  }
}