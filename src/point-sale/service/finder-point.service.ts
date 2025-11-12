import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { PaginationPointSaleService } from 'src/common/service/pagination/client/point-sale/paginate-poitn-sale.service';
import { FilterPointSaleDto } from 'src/point-sale/dto/filter-point-sale-dto';
import { PaginatedResponse } from 'src/common/service/interfaces/pagination-service';
import { ExceptionService } from 'src/common/service/exception.service';

@Injectable()
export class FinderPointService {
  private readonly logger = new Logger(FinderPointService.name);

  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private readonly paginate: PaginationPointSaleService,
    private readonly exceptionService: ExceptionService,
  ) { }

  async findAllPaginated(
    clientId: number,
    page: number = 1,
    limit: number = 10,
    filters: FilterPointSaleDto = {},
    activatePaginated: boolean = true,
  ): Promise<PaginatedResponse<any>> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const paginatedResult = await this.paginate.paginatePointSales({
        prisma: tenantDb,
        page,
        limit,
        filters,
        activatePaginated,
      });

      return paginatedResult;
    } catch (error) {
      this.logger.error(`Error al obtener point sales paginados: ${error.message}`);
      throw this.exceptionService.handleException(error, 'findAllPaginated', 'pointSale');
    }
  }

  async findOne(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const pointSale = await tenantDb.pointSale.findUnique({
        where: { id },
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
              }
            }
          },
          DetailtPointSaleInventory: {
            include: {
              inventory: {
                select: {
                  sale_price: true,
                  status: true,
                  remainingML: true,
                  invoice_number:true,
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
            }
          },
          user: { select: { id: true, name: true, email: true } },
        },
      });

      if (!pointSale) {
        throw new NotFoundException(`PointSale ${id} not found`);
      }

      return pointSale;
    } catch (error) {
      this.logger.error(`Error en findOne pointSale ${id}: ${error.message}`);
      throw this.exceptionService.handleException(error, 'findOne', 'pointSale');
    }
  }
}