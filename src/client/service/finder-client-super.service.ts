import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationClientSuperService } from 'src/common/service/pagination/super-admin/client/pagination-client-super.service';
import { FilterClientDto } from '../dto/filter-client.dto';
import { PaginatedResponse } from 'src/common/service/interfaces/pagination-service';

@Injectable()
export class FinderClientSuperService {
  private readonly logger = new Logger(FinderClientSuperService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly paginationClientSuperService: PaginationClientSuperService,
  ) {}

  /**
   * Paginated clients with filters
   */
  async findClientsPaginated(
    page = 1,
    limit = 10,
    filters?: FilterClientDto,
    activatePaginated = true,
  ): Promise<PaginatedResponse<any>> {
    try {
      this.logger.log(`Paginating clients page=${page} limit=${limit}`);
      const result = await this.paginationClientSuperService.paginateClients({
        prisma: this.prisma,
        page,
        limit,
        filters,
        activatePaginated,
      });
      return result;
    } catch (err) {
      this.logger.error(`Error paginating clients: ${err?.message ?? err}`);
      throw err;
    }
  }
}