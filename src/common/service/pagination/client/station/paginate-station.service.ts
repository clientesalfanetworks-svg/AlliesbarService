import { Injectable } from '@nestjs/common';
import { PaginatedResponse } from '../../../interfaces/pagination-service';
import { PaginationService } from '../../pagination.service';
import {
  FilterSettingsStationDto,
  FilterStationDto,
} from 'src/station/dto/filter-stations.dto';

/**
 * Servicio específico para la paginación de stations
 */
@Injectable()
export class PaginationStationService {
  constructor(private readonly paginationService: PaginationService) { }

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

      const finalActivatePaginated =
        filters?.activatePaginated !== undefined
          ? filters.activatePaginated
          : activatePaginated;

      // Construir el include dinámicamente
      const includeClause: any = {
        _count: {
          select: {
            inventories: {
              where: {
                OR: [
                  { status: 'CHECK_OUT' },
                  { status: 'CHECK_IN' },
                  { status: 'NEW' },
                ],
              },
            },
          },
        },
      };

      // Si se filtra por id_station, incluir los inventarios completos
      if (filters?.id_station) {
        includeClause.inventories = {
          where: {
            OR: [
              { status: 'CHECK_OUT' },
              { status: 'CHECK_IN' },
              { status: 'NEW' },
            ],
          },
          select: {
            id: true,
            remainingML: true,
            status: true,
            bottle: {
              select: {
                id: true,
                name: true,
                photo: true,
              },
            },
          },
        };
      }

      return await this.paginationService.paginateEntity<T>({
        prisma,
        entity: 'typeStation',
        page,
        limit,
        filters,
        include: includeClause,
        orderBy: {
          type: 'desc',
        },
        activatePaginated: finalActivatePaginated,
        buildWhereClause: (filters) => this.buildStationWhereClause(filters),
      });
    } catch (error) {
      console.error('Error paginating stations:', error);
      throw new Error(`Error paginating stations: ${error.message}`);
    }
  }

  /**
   * Pagina los registros de stations con opciones específicas
   */
  async paginateSettingsStation<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterSettingsStationDto;
    activatePaginated?: boolean;
  }): Promise<PaginatedResponse<T>> {
    try {
      const {
        prisma,
        page = 1,
        limit = 30,
        filters,
        activatePaginated = true,
      } = options;

      // Extraer activatePaginated del filtro si está definido
      const finalActivatePaginated = activatePaginated;
      // Usar el servicio genérico de paginación
      return await this.paginationService.paginateEntity<T>({
        prisma,
        entity: 'bottleConfigStation',
        page,
        limit,
        filters,
        include: {
          bottleClient: {
            select: {
              name: true,
              photo: true,
            },
          },
        },
        orderBy: {
          id_bottle_client: 'asc',
        },
        activatePaginated: finalActivatePaginated,
        buildWhereClause: (filters) =>
          this.buildSettingsStationWhereClause(filters),
      });
    } catch (error) {
      console.error('Error paginating stations:', error);
      throw new Error(`Error paginating stations: ${error.message}`);
    }
  }

  /**
   * Construye la cláusula where para el station compatible con MySQL
   */
  private buildStationWhereClause(filters?: FilterStationDto): any {
    const whereClause: any = {};

    if (!filters) return whereClause;

    if (filters.isActive !== undefined) {
      whereClause.is_active = filters.isActive;
    }

    // Filtro por ID de estación
    if (filters.id_station) {
      whereClause.id = filters.id_station;
    }

    // Filtro de búsqueda
    if (filters.search && filters.search.trim() !== '') {
      const searchTerm = filters.search.trim();
      whereClause.OR = [{ type: { contains: searchTerm } }];
    }

    return whereClause;
  }

  /**
   * Construye la cláusula where para el satation compatible con MySQL
   */
  private buildSettingsStationWhereClause(filters?: FilterStationDto): any {
    const whereClause: any = {};

    if (!filters) return whereClause;

    if (filters['id']) {
      whereClause.id_type_station = filters['id'];
    }

    // Filtro de búsqueda - IMPORTANTE: cambio de sintaxis para MySQL
    if (filters.search && filters.search.trim() !== '') {
      const searchTerm = filters.search.trim();

      // Alternativa: usar equals
      whereClause.OR = [{ bottleClient: { name: { contains: searchTerm } } }];
    }

    return whereClause;
  }
}
