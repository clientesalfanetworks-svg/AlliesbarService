import { Injectable } from '@nestjs/common';
import { PaginatedResponse } from '../../../interfaces/pagination-service';
import { PaginationService } from '../../pagination.service';
import { FilterInventoryDto } from 'src/inventory/dto/filter-inventory.dto';

/**
 * Servicio específico para la paginación de inventario
 */
@Injectable()
export class PaginationInventoryService {
  constructor(private readonly paginationService: PaginationService) { }

  /**
   * Pagina los registros de inventario con opciones específicas
   */
  async paginateInventory<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterInventoryDto;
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
        entity: 'inventory',
        page,
        limit,
        filters,
        include: {
          bottle: true,
          station: true,
          supplier: {
            select: {
              id: true,
              name: true
            }
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        getAdditionalStats: async () => {
          // estados que interesan: NEW, CHECK_IN, COURTESY, BROKEN
          const totalBottles = await prisma.inventory.count();
          const available = await prisma.inventory.count({
            where: { status: { in: ['NEW', 'CHECK_IN'] } },
          });
          const checkout = await prisma.inventory.count({
            where: { status: 'CHECK_OUT' },
          });
          const others = await prisma.inventory.count({
            where: { status: { in: ['COURTESY', 'BROKEN'] } },
          });
          let totalValue = 0;
          let currentCost = 0;
          try {
            const agg: any = await prisma.inventory.aggregate({
              _sum: {
                // nombres de columna esperados; si no existen devolverán null
                total_value: true,
                current_cost: true,
              },
            });

            totalValue = Number(agg._sum?.total_value ?? 0);
            currentCost = Number(agg._sum?.current_cost ?? 0);
          } catch (e) {
            // si aggregate falla por nombres de campos, hacemos fallback iterando registros
            // Fallback robusto: traemos todos los registros (sin select estricto) y calculamos
            // usando los campos que existan. Evitamos seleccionar campos desconocidos para Prisma.
            let items: any[] = [];
            try {
              // intentamos incluir la relación bottle si existe
              items = await prisma.inventory.findMany({ include: { bottle: true } });
            } catch (e2) {
              // si include falla (por diferencias en schema), traemos sin include
              items = await prisma.inventory.findMany();
            }

            for (const it of items) {
              // Cantidad: si no existe, asumimos 1 (inventario por ítem)
              const qty = Number(it.quantity ?? it.qty ?? 1);

              // totalValue:
              if (typeof it.total_value === 'number') {
                totalValue += Number(it.total_value);
              } else {
                // intentar derivar unit price desde varios campos posibles
                const unitCandidates = [
                  it.unit_price,
                  it.sale_price,
                  it.price,
                  it.cost,
                  it.current_cost,
                  it.bottle?.price,
                  it.bottle?.cost,
                  it.bottle?.current_cost,
                  it.bottle?.last_cost,
                ];
                const unit = Number(unitCandidates.find((v) => v !== undefined && v !== null) ?? 0);
                totalValue += qty * unit;
              }

              // currentCost:
              if (typeof it.current_cost === 'number') {
                currentCost += Number(it.current_cost);
              } else {
                const costCandidates = [
                  it.current_cost,
                  it.cost,
                  it.bottle?.current_cost,
                  it.bottle?.last_cost,
                  it.unit_price,
                  it.sale_price,
                ];
                const unitCost = Number(costCandidates.find((v) => v !== undefined && v !== null) ?? 0);
                currentCost += qty * unitCost;
              }
            }
          }
          return {
            totalBottles,
            available,
            checkout,
            others,
            totalValue,
            currentCost,
          };
        },
        orderBy: {
          updatedAt: 'desc',
        },
        activatePaginated: finalActivatePaginated,
        buildWhereClause: (filters) => this.buildInventoryWhereClause(filters),
      });
    } catch (error) {
      console.error('Error paginating inventory:', error);
      throw new Error(`Error paginating inventory: ${error.message}`);
    }
  }

  /**
   * Construye la cláusula where para el inventario compatible con MySQL
   */
  private buildInventoryWhereClause(filters?: FilterInventoryDto): any {
    const whereClause: any = {};

    if (!filters) return whereClause;

    // Filtros básicos
    if (filters.id_bottle) {
      whereClause.id_bottle = filters.id_bottle;
    }

    if (filters.id_station) {
      whereClause.id_station = filters.id_station;
    }

    if (filters.status) {
      whereClause.status = filters.status;
    }

    if (filters.statusCount) {
      whereClause.bottle = {
        Count: {
          some: {
            status: filters.statusCount
          }
        }
      };
    }

    if (filters.category) {
      whereClause.bottle = {
        ...whereClause.bottle,
        category: filters.category
      };
    }  
    if (filters.invoice_number) {
      whereClause.invoice_number = { contains: filters.invoice_number };
    }

    // discharge_date: if discharge_date_end is provided use a range,
    // otherwise keep existing single-date behavior.
    if (filters.discharge_date) {
      const startRaw = filters.discharge_date;
      const endRaw = (filters as any).discharge_date_end; // optional end date

      const startDate = new Date(startRaw);
      if (!isNaN(startDate.getTime())) {
        if (endRaw) {
          const endDate = new Date(endRaw);
          if (!isNaN(endDate.getTime())) {
            // normalize to full day range
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            // swap if end before start
            if (end < start) {
              const tmp = new Date(start);
              start.setTime(end.getTime());
              end.setTime(tmp.getTime());
            }

            whereClause.discharge_date = { gte: start, lte: end };
          } else {
            // invalid end -> fallback to single date as before
            whereClause.discharge_date = startDate;
          }
        } else {
          // no end provided -> existing behavior
          whereClause.discharge_date = startDate;
        }
      }
    }

    // Filtro de búsqueda - IMPORTANTE: cambio de sintaxis para MySQL
    if (filters.search && filters.search.trim() !== '') {
      const searchTerm = filters.search.trim();

      // Alternativa: usar equals
      whereClause.OR = [
        { bottle: { brand: { contains: searchTerm } } },
        { bottle: { name: { contains: searchTerm } } },
        { station: { type: { contains: searchTerm } } },
      ];
    }

    return whereClause;
  }
}
