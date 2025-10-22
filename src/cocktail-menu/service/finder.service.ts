import { Injectable, Logger } from '@nestjs/common';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { PaginationCocktailService } from 'src/common/service/pagination/client/cocktail-menu/pagination-cocktail.service';
import { FilterCocktailDto } from '../dto/filter-cocktail.dto';
import { PaginatedResponse } from 'src/common/service/interfaces/pagination-service';

@Injectable()
export class FinderService {
  private readonly logger = new Logger(FinderService.name);

  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private readonly paginationCocktailService: PaginationCocktailService,
  ) {}

  /**
   * Paginate cocktails for a given client using provided filters.
   */
  async paginate(
    filters: FilterCocktailDto,
    clientId: number,
    page = 1,
    limit = 10,
  ): Promise<PaginatedResponse<any>> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const result = await this.paginationCocktailService.paginateCocktails({
        prisma: tenantDb,
        page,
        limit,
        filters,
        activatePaginated: filters?.activatePaginated,
      });

      return result;
    } catch (error) {
      this.logger.error('Error paginating cocktails', error);
      throw error;
    }
  }
}