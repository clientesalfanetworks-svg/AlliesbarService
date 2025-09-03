import { Injectable, Logger } from '@nestjs/common';
import { PaginatedResponse } from 'src/common/service/interfaces/pagination-service'; 
import { PaginationService } from '../../pagination.service';
import { FilterEventDto } from 'src/event/dto/filter-event.dto'; 

@Injectable()
export class PaginationEventService {
  private readonly logger = new Logger(PaginationEventService.name);

  constructor(
    private readonly paginationService: PaginationService,
  ) {}

  async paginateEvent<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterEventDto;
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
        entity: 'event',
        page,
        limit,
        filters,
        orderBy: { id: 'desc' },
        activatePaginated: finalActivatePaginated,
        buildWhereClause: (f) => this.buildEventWhereClause(f),
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          BottlesStations: true
        }
      });

      // Procesa los eventos para formatear las fechas si es necesario
      this.processEventDates(result);

      return result;
    } catch (error) {
      this.logger.error('Error paginating events:', error);
      throw new Error(`Error paginating events: ${error.message}`);
    }
  }

  private processEventDates<T>(paginated: PaginatedResponse<T>) {
    if (!paginated) return;

    const processItems = (items: any[]) => {
      if (!Array.isArray(items) || items.length === 0) return;
      
      items.forEach(event => {
        if (event.date) {
          // Si necesitas formatear la fecha para la UI
          const date = new Date(event.date);
          event.formattedDate = date.toISOString().split('T')[0];
        }
      });
    };

    processItems((paginated as any).items);
    
    if ((paginated as any).nextPages && Array.isArray((paginated as any).nextPages)) {
      for (const page of (paginated as any).nextPages) {
        processItems(page.items);
      }
    }
  }

  private buildEventWhereClause(filters?: FilterEventDto): any {
    const where: any = {};
    if (!filters) return where;

    if (filters.id) where.id = filters.id;
    if (filters.type) where.type = filters.type;
    if (filters.location) where.location = { contains: filters.location };
    if (filters.status) where.status = filters.status;
    if (filters.id_user) where.id_user = filters.id_user;
    
    // Filtro por rango de fechas
    if (filters.dateFrom || filters.dateTo) {
      where.date = {};
      
      if (filters.dateFrom) {
        where.date.gte = new Date(filters.dateFrom);
      }
      
      if (filters.dateTo) {
        where.date.lte = new Date(filters.dateTo);
      }
    }

    // Búsqueda por texto en tipo, ubicación o ID
    if (filters.search && filters.search.trim() !== '') {
      const s = filters.search.trim();
      const or: any[] = [
        { type: { contains: s, mode: 'insensitive' } },
        { location: { contains: s, mode: 'insensitive' } },
      ];
      
      // Si la búsqueda es numérica, busca también por ID exacto
      if (/^\d+$/.test(s)) {
        or.push({ id: Number(s) });
      }
      
      where.OR = or;
    }

    return where;
  }
}