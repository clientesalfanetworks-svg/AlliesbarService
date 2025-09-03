import { Injectable } from '@nestjs/common';
import { PaginatedResponse } from '../../../interfaces/pagination-service';
import { PaginationService } from '../../pagination.service';
import { FilterStationDto } from 'src/station/dto/filter-stations.dto';

/**
 * Servicio específico para la paginación de stations
 */
@Injectable()
export class PaginationStationService {
  constructor(private readonly paginationService: PaginationService) {}

  /**
   * Pagina los registros de stations con opciones específicas
   */
  async paginateStation<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterStationDto;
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

      // Extraer activatePaginated del filtro si está definido
      const finalActivatePaginated =
        filters?.activatePaginated !== undefined
          ? filters.activatePaginated
          : activatePaginated;

      // Usar el servicio genérico de paginación
      return await this.paginationService.paginateEntity<T>({
        prisma,
        entity: 'typeStation',
        page,
        limit,
        filters,
        include: {
          _count: {
            select: {
              inventories: {
                where: {

                  OR: [
                    {
                      status: 'CHECK_OUT',
                    },
                    {
                      status: 'CHECK_IN',
                    },
                    {
                      status: 'NEW',
                    },
                  ],
                },
              },
            },
          },
        }, 
        orderBy: {
          type: 'desc',
        },
        activatePaginated: finalActivatePaginated,
        buildWhereClause: (filters) => this.buildInventoryWhereClause(filters),
      });
    } catch (error) {
      console.error('Error paginating stations:', error);
      throw new Error(`Error paginating stations: ${error.message}`);
    }
  }

  /**
   * Construye la cláusula where para el satation compatible con MySQL
   */
  private buildInventoryWhereClause(filters?: FilterStationDto): any {
    const whereClause: any = {};

    if (!filters) return whereClause;


    if (filters.isActive ) {
      whereClause.is_active = filters.isActive;
    }

  

    // Filtro de búsqueda - IMPORTANTE: cambio de sintaxis para MySQL
    if (filters.search && filters.search.trim() !== '') {
      const searchTerm = filters.search.trim();

      // Alternativa: usar equals
      whereClause.OR = [
        {  type: { contains: searchTerm } },
      ];
    }

    return whereClause;
  }
}
