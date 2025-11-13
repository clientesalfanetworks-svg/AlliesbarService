import { Injectable, Logger } from '@nestjs/common';
import { PaginatedResponse } from 'src/common/service/interfaces/pagination-service';
import { PaginationService } from '../../pagination.service';
import { FilterPointSaleDto } from 'src/point-sale/dto/filter-point-sale-dto';

@Injectable()
export class PaginationPointSaleService {
    private readonly logger = new Logger(PaginationPointSaleService.name);

    constructor(private readonly paginationService: PaginationService) { }

    async paginatePointSales<T>(options: {
        prisma: any;
        page?: number;
        limit?: number;
        filters?: FilterPointSaleDto;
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
                entity: 'pointSale',
                page,
                limit,
                filters,
                orderBy: { id: 'desc' },
                activatePaginated: finalActivatePaginated,
                buildWhereClause: (f) => this.buildWhereClause(f),
                include: {
                    DetailtPointSaleCocktail: {
                        include: {
                            cocktailMenu: {
                                select: {
                                    name: true,
                                    price_sale: true,
                                    cost: true,
                                    photo: true,
                                    isAlcoholic: true,
                                    category: true,
                                    status: true,
                                }
                            },
                        },
                    },
                    DetailtPointSaleInventory: {
                        include: {
                            inventory: {
                                select: {
                                    sale_price: true,
                                    status: true,
                                    remainingML: true,
                                    invoice_number: true,
                                    station: {
                                        select: {
                                            id: true,
                                            type: true,
                                        }
                                    },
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
            this.logger.error('Error paginating point sales:', error);
            throw error;
        }
    }

    private buildWhereClause(filters?: any): any {
        if (!filters) return {};

        const conditions: any[] = [];

        // Process id - must be number
        if (filters.id !== undefined && filters.id !== null) {
            const idNum = Number(filters.id);
            if (!isNaN(idNum)) {
                conditions.push({ id: idNum });
            }
        }

        // Process user id - must be number
        if (filters.id_user !== undefined && filters.id_user !== null) {
            const userIdNum = Number(filters.id_user);
            if (!isNaN(userIdNum)) {
                conditions.push({ id_user: userIdNum });
            }
        }

        if (filters.id_station !== undefined && filters.id_station !== null) {
            const stationIdNum = Number(filters.id_station);
            if (!isNaN(stationIdNum)) {
                conditions.push({ id_station: stationIdNum });
            }
        }

        // Client name - case insensitive contains (MySQL es case-insensitive por defecto)
        if (filters.client) {
            conditions.push({
                client: {
                    contains: filters.client,
                }
            });
        }

        // Payment method - exact match with enum
        if (filters.payment_method) {
            conditions.push({
                payment_method: filters.payment_method.toUpperCase()
            });
        }

        // Total range
        if (filters.totalMin !== undefined || filters.totalMax !== undefined) {
            const totalCondition: any = {};

            if (filters.totalMin !== undefined) {
                const min = Number(filters.totalMin);
                if (!isNaN(min)) {
                    totalCondition.gte = min;
                }
            }

            if (filters.totalMax !== undefined) {
                const max = Number(filters.totalMax);
                if (!isNaN(max)) {
                    totalCondition.lte = max;
                }
            }

            if (Object.keys(totalCondition).length > 0) {
                conditions.push({ total: totalCondition });
            }
        }

        // Date range filter (createdAt)
        if (filters.dateFrom || filters.dateTo) {
            const dateCondition: any = {};

            if (filters.dateFrom) {
                // Start of day
                const fromDate = new Date(filters.dateFrom);
                fromDate.setHours(0, 0, 0, 0);
                dateCondition.gte = fromDate;
            }

            if (filters.dateTo) {
                // End of day
                const toDate = new Date(filters.dateTo);
                toDate.setHours(23, 59, 59, 999);
                dateCondition.lte = toDate;
            }

            if (Object.keys(dateCondition).length > 0) {
                conditions.push({ cretedAt: dateCondition });
            }
        }

        // Tax presence check
        if (filters.taxPresent !== undefined) {
            const isTaxPresent =
                filters.taxPresent === true ||
                filters.taxPresent === 'true' ||
                filters.taxPresent === 1 ||
                filters.taxPresent === '1';
            if (isTaxPresent) {
                conditions.push({
                    AND: [
                        { tax: { not: null } },
                        { tax: { gt: 0 } }
                    ]
                });
            } else {
                conditions.push({
                    OR: [
                        { tax: null },
                        { tax: 0 }
                    ]
                });
            }
        }

        // Related cocktail
        if (filters.cocktail_id) {
            const cocktailId = Number(filters.cocktail_id);
            if (!isNaN(cocktailId)) {
                conditions.push({
                    DetailtPointSaleCocktail: {
                        some: { id_cocktail: cocktailId }
                    }
                });
            }
        }

        // Related inventory
        if (filters.inventory_id) {
            const inventoryId = Number(filters.inventory_id);
            if (!isNaN(inventoryId)) {
                conditions.push({
                    DetailtPointSaleInventory: {
                        some: { id_inventory: inventoryId }
                    }
                });
            }
        }

        // Generic search (MySQL es case-insensitive por defecto)
        if (filters.search && filters.search.trim() !== '') {
            const searchTerm = filters.search.trim();
            const searchConditions: any[] = [
                { client: { contains: searchTerm } }
            ];

            // If search looks like a number, also search by id
            if (/^\d+$/.test(searchTerm)) {
                searchConditions.push({ id: Number(searchTerm) });
            }

            conditions.push({ OR: searchConditions });
        }

        // If no conditions, return empty where clause
        if (conditions.length === 0) {
            return {};
        }

        // If only one condition, return it directly
        if (conditions.length === 1) {
            return conditions[0];
        }

        // Multiple conditions - combine with AND
        return { AND: conditions };
    }
}