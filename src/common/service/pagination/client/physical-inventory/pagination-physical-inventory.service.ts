import { Injectable } from '@nestjs/common';
import { PaginatedResponse } from '../../../interfaces/pagination-service';
import { PaginationService } from '../../pagination.service';
import { FilterPhysicalInventoryDto } from 'src/physical-inventory/dto/filter-physical-inventory.dto';

@Injectable()
export class PaginationPhysicalInventoryService {
  constructor(private readonly paginationService: PaginationService) {}

  /**
   * General pagination: Paginate inventory headers with summary info (no full details)
   */
  async paginatePhysicalInventory<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterPhysicalInventoryDto;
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

      // If ID is provided, use the detail pagination method
      if (filters?.id) {
        return this.paginatePhysicalInventoryDetails(options);
      }

      // Normal pagination for headers with summary
      const result = await this.paginationService.paginateEntity<T>({
        prisma,
        entity: 'physicalInventory',
        page,
        limit,
        filters,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              lastName: true,
              email: true,
            },
          },
          station: true,
          _count: {
            select: {
              details: true,
            },
          },
        },
        orderBy: { date: 'desc' },
        activatePaginated: finalActivatePaginated,
        buildWhereClause: (filters) => this.buildWhereClause(filters),
        getAdditionalStats: async () => {
          const totalRecords = await prisma.physicalInventory.count();
          
          // Get totals from all inventories
          const detailsAggregation = await prisma.physicalInventoryDetail.aggregate({
            _sum: { 
              quantity: true,
              cost: true,
              total_cost: true,
            },
          });

          return {
            totalRecords,
            totalQuantity: detailsAggregation._sum.quantity || 0,
            totalCost: detailsAggregation._sum.cost || 0,
            totalValue: detailsAggregation._sum.total_cost || 0,
          };
        },
      });

      // Add summary info for each inventory in items and nextPages
      if (result.items && result.items.length > 0) {
        const inventoriesWithSummary = await Promise.all(
          (result.items as any[]).map(async (inventory) => {
            const summary = await prisma.physicalInventoryDetail.aggregate({
              where: { id_physical_inventory: inventory.id },
              _sum: {
                quantity: true,
                cost: true,
                total_cost: true,
              },
              _count: true,
            });

            return {
              ...inventory,
              summary: {
                totalItems: summary._count,
                totalQuantity: summary._sum.quantity || 0,
                totalCost: summary._sum.cost || 0,
                totalValue: summary._sum.total_cost || 0,
              },
            };
          })
        );

        // Process nextPages items as well
        const processedNextPages = await Promise.all(
          result.nextPages.map(async (page) => {
            const pageItemsWithSummary = await Promise.all(
              page.items.map(async (inventory: any) => {
                const summary = await prisma.physicalInventoryDetail.aggregate({
                  where: { id_physical_inventory: inventory.id },
                  _sum: {
                    quantity: true,
                    cost: true,
                    total_cost: true,
                  },
                  _count: true,
                });

                return {
                  ...inventory,
                  summary: {
                    totalItems: summary._count,
                    totalQuantity: summary._sum.quantity || 0,
                    totalCost: summary._sum.cost || 0,
                    totalValue: summary._sum.total_cost || 0,
                  },
                };
              })
            );

            return {
              ...page,
              items: pageItemsWithSummary,
            };
          })
        );

        return {
          ...result,
          items: inventoriesWithSummary as T[],
          nextPages: processedNextPages,
        };
      }

      return result;
    } catch (error) {
      console.error('Error paginating physical inventory:', error);
      throw new Error(`Error paginating physical inventory: ${error.message}`);
    }
  }

  /**
   * Detail pagination: Paginate details of a specific inventory by ID
   */
  private async paginatePhysicalInventoryDetails<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterPhysicalInventoryDto;
    activatePaginated?: boolean;
  }): Promise<PaginatedResponse<T>> {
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
        
    const inventory = await prisma.physicalInventory.findUnique({
      where: { id: filters!.id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            lastName: true,
            email: true,
          },
        },
        station: true,
      },
    });

    if (!inventory) {
      return {
        pagination: {
          totalItems: 0,
          itemsPerPage: limit,
          currentPage: 1,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
        items: [],
        nextPages: [],
      };
    }

    // Count total details
    const totalDetails = await prisma.physicalInventoryDetail.count({
      where: { id_physical_inventory: filters!.id },
    });

    const effectiveLimit = finalActivatePaginated ? limit : totalDetails;
    const totalPages = finalActivatePaginated ? Math.ceil(totalDetails / limit) : 1;
    const skip = finalActivatePaginated ? (page - 1) * limit : 0;

    // Get paginated details
    const details = await prisma.physicalInventoryDetail.findMany({
      where: { id_physical_inventory: filters!.id },
      skip,
      take: effectiveLimit,
      orderBy: { id: 'asc' },
      include: {
        bottle: true,
      },
    });

    // Get aggregations for all details (not just current page)
    const detailsAggregation = await prisma.physicalInventoryDetail.aggregate({
      where: { id_physical_inventory: filters!.id },
      _sum: { 
        quantity: true,
        cost: true,
        total_cost: true,
      },
    });

    const hasNextPage = finalActivatePaginated && page < totalPages;
    const hasPreviousPage = finalActivatePaginated && page > 1;

    // Build nextPages for detail pagination
    const nextPagesItems: any[] = [];
    
    if (finalActivatePaginated) {
      // Fetch up to 2 next pages
      for (let i = 0; i < Math.min(2, totalPages - page); i++) {
        const nextPage = page + i + 1;
        const nextSkip = (nextPage - 1) * limit;
        
        const nextDetails = await prisma.physicalInventoryDetail.findMany({
          where: { id_physical_inventory: filters!.id },
          skip: nextSkip,
          take: limit,
          orderBy: { id: 'asc' },
          include: {
            bottle: true,
          },
        });

        if (nextDetails.length > 0) {
          nextPagesItems.push({
            pageNumber: nextPage,
            items: [{ ...inventory, details: nextDetails }],
          });
        }
      }
    }

    return {
      pagination: {
        totalItems: totalDetails,
        itemsPerPage: effectiveLimit,
        currentPage: page,
        totalPages,
        hasNextPage,
        hasPreviousPage,
        totalQuantity: detailsAggregation._sum.quantity || 0,
        totalCost: detailsAggregation._sum.cost || 0,
        totalValue: detailsAggregation._sum.total_cost || 0,
      },
      items: [{ ...inventory, details }] as T[],
      nextPages: nextPagesItems,
    };
  }

  private buildWhereClause(filters?: FilterPhysicalInventoryDto): any {
    const whereClause: any = {};

    if (!filters) return whereClause;


    if (filters.id) {
      whereClause.id = filters.id;
    }

    if (filters.id_user) {
      whereClause.id_user = filters.id_user;
    }

    // Filter by station
    if (filters.id_station) {
      whereClause.id_station = filters.id_station;
    }

    // Filter by is_baseline
    if (filters.is_baseline !== undefined) {
      whereClause.is_baseline = filters.is_baseline;
    }

    // Filter by bottle in details
    if (filters.id_bottle) {
      whereClause.details = {
        some: {
          id_bottle: filters.id_bottle,
        },
      };
    }

    // Date range filter
    if (filters.date_from) {
      const startDate = new Date(filters.date_from);
      if (!isNaN(startDate.getTime())) {
        if (filters.date_to) {
          const endDate = new Date(filters.date_to);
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

            whereClause.date = { gte: start, lte: end };
          } else {
            whereClause.date = startDate;
          }
        } else {
          whereClause.date = startDate;
        }
      }
    }

    // Search filter (inventory name or bottle name in details)
    if (filters.search && filters.search.trim() !== '') {
      const searchTerm = filters.search.trim();

      whereClause.OR = [
        { name: { contains: searchTerm } },
        { 
          details: {
            some: {
              bottle: {
                OR: [
                  { name: { contains: searchTerm } },
                  { brand: { contains: searchTerm } },
                ],
              },
            },
          },
        },
      ];
    }

    return whereClause;
  }
}
