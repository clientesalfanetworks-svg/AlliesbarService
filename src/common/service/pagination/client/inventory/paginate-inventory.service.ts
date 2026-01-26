import { Injectable } from '@nestjs/common';
import { PaginatedResponse } from '../../../interfaces/pagination-service';
import { PaginationService } from '../../pagination.service';
import { FilterInventoryDto } from 'src/inventory/dto/filter-inventory.dto';
import { LowStockService } from './low-stock.service';
import { BottleLevelService } from './level-filter.service';

/**
 * Servicio específico para la paginación de inventario
 */
@Injectable()
export class PaginationInventoryService {
  constructor(
    private readonly paginationService: PaginationService,
    private readonly lowStockService: LowStockService,
    private readonly bottleLevelService: BottleLevelService,
  ) { }

  /**
   * Pagina los registros de inventario con opciones específicas
   */
  async paginateInventory<T extends { bottle?: { milliliters?: number }; remainingML?: number }>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterInventoryDto;
    activatePaginated?: boolean;
    lowStock?: boolean;
    goodLevel?: boolean;
    lowLevel?: boolean;
    criticalLevel?: boolean;
    abandoned?: boolean;
    sortDescending?: boolean;
    usage?: boolean;
  }): Promise<PaginatedResponse<T>> {
    try {
      const {
        prisma,
        page = 1,
        limit = 10,
        filters,
        activatePaginated = true,
        lowStock = false,
        goodLevel = false,
        lowLevel = false,
        criticalLevel = false,
        abandoned = false,
        sortDescending = false,
        usage = false,
      } = options;

      // Extraer activatePaginated del filtro si está definido
      const finalActivatePaginated =
        filters?.activatePaginated !== undefined
          ? filters.activatePaginated
          : activatePaginated;

      // Preparar los filtros modificados
      const modifiedFilters = { ...filters };

      // REPORTE DE USO: Si usage = true, obtener las 10 botellas más consumidas
      if (usage) {
        return await this.getUsageReport(prisma, filters);
      }

      // Identificar si hay un filtro de nivel activo
      const activeLevel = goodLevel ? 'good' : (lowLevel ? 'low' : (criticalLevel ? 'critical' : null));

      // Si lowStock está activado y hay una estación especificada, aplicar filtro de stock bajo
      if (lowStock && filters?.id_station) {
        // Obtener IDs de botellas con stock bajo para esta estación
        const lowStockBottleIds = await this.lowStockService.getLowStockBottleIds(
          prisma,
          filters.id_station,
          filters?.id_bottle
        );

        if (lowStockBottleIds.length > 0) {
          modifiedFilters.id_bottle_in = lowStockBottleIds;
        } else {
          // No hay botellas con stock bajo, forzamos resultados vacíos
          modifiedFilters.id_bottle_in = [-1]; // Un ID que no existe
        }
      }

      // Usar el servicio genérico de paginación con los filtros modificados
      let result = await this.paginationService.paginateEntity<T>({
        prisma,
        entity: 'inventory',
        page,
        limit,
        filters: modifiedFilters,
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
          // EXCLUIR ABANDONED de todas las estadísticas excepto su contador específico
          const totalBottles = await prisma.inventory.count({
            where: { status: { not: 'ABANDONED' } },
          });
          const available = await prisma.inventory.count({
            where: { status: { in: ['NEW', 'CHECK_IN'] } },
          });
          const checkout = await prisma.inventory.count({
            where: { status: 'CHECK_OUT' },
          });
          const others = await prisma.inventory.count({
            where: { status: { in: ['COURTESY', 'BROKEN'] } },
          });
          // Contador específico para ABANDONED
          const abandoned = await prisma.inventory.count({
            where: { status: 'ABANDONED' },
          });
          let totalValue = 0;
          let currentCost = 0;
          try {
            const agg: any = await prisma.inventory.aggregate({
              where: { status: { not: 'ABANDONED' } },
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
              // intentamos incluir la relación bottle si existe - EXCLUIR ABANDONED
              items = await prisma.inventory.findMany({ 
                where: { status: { not: 'ABANDONED' } },
                include: { bottle: true } 
              });
            } catch (e2) {
              // si include falla (por diferencias en schema), traemos sin include - EXCLUIR ABANDONED
              items = await prisma.inventory.findMany({
                where: { status: { not: 'ABANDONED' } }
              });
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
            abandoned,
            totalValue,
            currentCost,
          };
        },
        orderBy: sortDescending 
          ? { bottle: { name: 'desc' } }  // Z-A (descendente)
          : { bottle: { name: 'asc' } },   // A-Z (ascendente)
        activatePaginated: finalActivatePaginated,
        buildWhereClause: (filters) => this.buildInventoryWhereClause(filters, abandoned),
      });

      // APLICAMOS EL FILTRO POR NIVEL DIRECTAMENTE
      // Si hay filtro de nivel activo, filtrar los resultados por el porcentaje real de llenado
      if (activeLevel && result.items && result.items.length > 0) {
        result.items = this.bottleLevelService.filterItemsByLevel(result.items, activeLevel);

        // Filtrar páginas siguientes si existen
        if (result.nextPages && result.nextPages.length > 0) {
          const newNextPages: Array<{ pageNumber: number; items: T[] }> = [];
          for (const nextPage of result.nextPages) {
            if (nextPage.items && nextPage.items.length > 0) {
              const filteredNextItems = this.bottleLevelService.filterItemsByLevel(nextPage.items, activeLevel);
              if (filteredNextItems.length > 0) {
                newNextPages.push({
                  ...nextPage,
                  items: filteredNextItems
                });
              }
            }
          }
          result.nextPages = newNextPages;
        }
      }

      return result;
    } catch (error) {
      console.error('Error paginating inventory:', error);
      throw new Error(`Error paginating inventory: ${error.message}`);
    }
  }

  /**
   * Construye la cláusula where para el inventario compatible con MySQL
   */
  private buildInventoryWhereClause(filters?: FilterInventoryDto, abandoned: boolean = false): any {
    const whereClause: any = {};

    if (!filters) {
      // LÓGICA ABANDONED: Si abandoned = true, traer SOLO ABANDONED
      // Si abandoned = false (default), EXCLUIR ABANDONED
      if (abandoned) {
        whereClause.status = 'ABANDONED';
      } else {
        whereClause.status = { not: 'ABANDONED' };
      }
      return whereClause;
    }

    // Filtros básicos - gestionar id_bottle que puede ser número o objeto con 'in'
    if (filters.id_bottle) {
      if (typeof filters.id_bottle === 'object' && 'in' in filters.id_bottle) {
        // Si es un objeto con propiedad 'in' (array de IDs), usarlo directamente
        whereClause.id_bottle = filters.id_bottle;
      } else {
        // Si es un número único
        whereClause.id_bottle = filters.id_bottle;
      }
    }

    if (filters.id_bottle_in) {
      whereClause.id_bottle = { in: filters.id_bottle_in };
    }

    // Soporte para filtro de múltiples botellas
    if (filters.id_bottle_in && Array.isArray(filters.id_bottle_in) && filters.id_bottle_in.length > 0) {
      whereClause.id_bottle = { in: filters.id_bottle_in };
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
      const categoryUpper = filters.category.toUpperCase();
      
      // Si la categoría es LIQUOR, traer todo EXCEPTO Beer, Wine y Supplies
      if (categoryUpper === 'LIQUOR') {
        whereClause.bottle = {
          ...whereClause.bottle,
          category: {
            notIn: ['BEER', 'WINE', 'SUPPLIES']
          }
        };
      } else {
        // Para otras categorías, filtrar normalmente
        whereClause.bottle = {
          ...whereClause.bottle,
          category: filters.category
        };
      }
    }
    if (filters.invoice_number) {
      whereClause.invoice_number = { contains: filters.invoice_number };
    }

    // Filtro por barcode de botella
    if (filters.barcode) {
      whereClause.bottle = {
        ...whereClause.bottle,
        barcode: filters.barcode
      };
      
      // Cuando se filtra por barcode, solo traer estados: NEW, CHECK_OUT, CHECK_IN
      if (!whereClause.status || typeof whereClause.status === 'object') {
        whereClause.status = { in: ['NEW', 'CHECK_OUT', 'CHECK_IN'] };
      }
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
        { QRCode: { contains: searchTerm } }

      ];
    }

    // LÓGICA ABANDONED: Aplicar filtro después de procesar todos los demás filtros
    // Si abandoned = true: traer SOLO inventarios ABANDONED
    // Si abandoned = false (default): EXCLUIR completamente ABANDONED
    if (abandoned) {
      // Forzar status a ABANDONED (sobrescribe cualquier filtro de status previo)
      whereClause.status = 'ABANDONED';
    } else {
      // Si NO hay filtro de status, excluir ABANDONED por defecto
      if (!whereClause.status) {
        whereClause.status = { not: 'ABANDONED' };
      }
      // Si ya hay un filtro de status específico, respetarlo (no agregar exclusión)
    }

    return whereClause;
  }

  /**
   * Obtiene un reporte de las 10 botellas más consumidas
   * Contempla filtros de fechas, categoría y estación
   */
  private async getUsageReport<T>(prisma: any, filters?: FilterInventoryDto): Promise<PaginatedResponse<T>> {
    try {
      // Construir la cláusula where basada en los filtros
      const whereClause: any = { status: { not: 'ABANDONED' } };

      // Aplicar filtros
      if (filters?.id_station) {
        whereClause.id_station = filters.id_station;
      }

      if (filters?.category) {
        const categoryUpper = filters.category.toUpperCase();
        
        // Si la categoría es LIQUOR, traer todo EXCEPTO Beer, Wine y Supplies
        if (categoryUpper === 'LIQUOR') {
          whereClause.bottle = {
            ...whereClause.bottle,
            category: {
              notIn: ['BEER', 'WINE', 'SUPPLIES']
            }
          };
        } else {
          // Para otras categorías, filtrar normalmente
          whereClause.bottle = {
            ...whereClause.bottle,
            category: filters.category
          };
        }
      }

      // Filtro de rango de fechas
      if (filters?.discharge_date) {
        const startRaw = filters.discharge_date;
        const endRaw = (filters as any).discharge_date_end;

        const startDate = new Date(startRaw);
        if (!isNaN(startDate.getTime())) {
          if (endRaw) {
            const endDate = new Date(endRaw);
            if (!isNaN(endDate.getTime())) {
              const start = new Date(startDate);
              start.setHours(0, 0, 0, 0);
              const end = new Date(endDate);
              end.setHours(23, 59, 59, 999);
              
              if (end < start) {
                const tmp = new Date(start);
                start.setTime(end.getTime());
                end.setTime(tmp.getTime());
              }

              whereClause.discharge_date = { gte: start, lte: end };
            } else {
              whereClause.discharge_date = startDate;
            }
          } else {
            whereClause.discharge_date = startDate;
          }
        }
      }

      // Obtener todas las botellas que cumplen con los filtros
      const inventories = await prisma.inventory.findMany({
        where: whereClause,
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
      });

      // Agrupar por id_bottle y calcular consumo total
      const bottleConsumption = new Map<number, {
        bottle: any;
        totalConsumed: number;
        count: number;
        totalCost: number;
        countNew: number;
        countTransferred: number;
        station?: any;
        supplier?: any;
      }>();

      for (const inv of inventories) {
        const bottleId = inv.id_bottle;
        const consumed = inv.lastUseML || 0;
        const cost = inv.cost || inv.current_cost || inv.bottle?.cost || 0;

        if (!bottleConsumption.has(bottleId)) {
          bottleConsumption.set(bottleId, {
            bottle: inv.bottle,
            totalConsumed: 0,
            count: 0,
            totalCost: 0,
            countNew: 0,
            countTransferred: 0,
            station: inv.station,
            supplier: inv.supplier,
          });
        }

        const current = bottleConsumption.get(bottleId)!;
        current.totalConsumed += consumed;
        current.count += 1;
        current.totalCost += cost;

        // Contar estados
        if (inv.status === 'NEW') {
          current.countNew += 1;
        } else if (inv.status === 'CHECK_OUT' || inv.status === 'CHECK_IN') {
          current.countTransferred += 1;
        }
      }

      // Convertir a array y ordenar por consumo total (mayor a menor)
      const sortedBottles = Array.from(bottleConsumption.entries())
        .map(([id_bottle, data]) => ({
          id_bottle,
          bottle: data.bottle,
          totalConsumedML: data.totalConsumed,
          totalBottlesUsed: data.count,
          totalCost: data.totalCost,
          countNew: data.countNew,
          countTransferred: data.countTransferred,
          station: data.station,
          supplier: data.supplier,
        }))
        .sort((a, b) => b.totalConsumedML - a.totalConsumedML)
        .slice(0, 10); // Top 10

      // Calcular estadísticas adicionales del reporte completo
      const totalBottlesInReport = sortedBottles.reduce((sum, item) => sum + item.totalBottlesUsed, 0);
      const totalMLConsumed = sortedBottles.reduce((sum, item) => sum + item.totalConsumedML, 0);
      const totalCostInReport = sortedBottles.reduce((sum, item) => sum + item.totalCost, 0);
      const totalNewBottles = sortedBottles.reduce((sum, item) => sum + item.countNew, 0);
      const totalTransferredBottles = sortedBottles.reduce((sum, item) => sum + item.countTransferred, 0);

      return {
        items: sortedBottles as any,
        pagination: {
          currentPage: 1,
          totalPages: 1,
          totalItems: sortedBottles.length,
          itemsPerPage: 10,
          hasNextPage: false,
          hasPreviousPage: false,
        },
        nextPages: [],
        additionalStats: {
          reportType: 'USAGE',
          topBottlesCount: sortedBottles.length,
          totalBottlesInReport,
          totalMLConsumed,
          totalCostInReport,
          totalNewBottles,
          totalTransferredBottles,
          filters: {
            station: filters?.id_station,
            category: filters?.category,
            dateRange: filters?.discharge_date ? {
              start: filters.discharge_date,
              end: (filters as any).discharge_date_end
            } : null
          }
        }
      } as any;
    } catch (error) {
      console.error('Error generating usage report:', error);
      throw new Error(`Error generating usage report: ${error.message}`);
    }
  }
}
