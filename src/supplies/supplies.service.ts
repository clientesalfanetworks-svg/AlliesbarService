import { Injectable, Logger } from '@nestjs/common';
import { CreateSupplyDto } from './dto/create-supply.dto';
import { UpdateSupplyDto } from './dto/update-supply.dto';
import { FilterSupplyDto } from './dto/filter-supply.dto';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { PaginationSuppliesService } from 'src/common/service/pagination/client/supplies/pagination-supplies.service';

@Injectable()
export class SuppliesService {
  private readonly logger = new Logger(SuppliesService.name);

  constructor(
    private tenantPrisma: TenantPrismaService,
    private paginationSuppliesService: PaginationSuppliesService,
  ) { }

  async create(createSupplyDto: CreateSupplyDto, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const data = { ...createSupplyDto };
      const response = await tenantDb.supplies.create({ data });
      return response;
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new Error('Unique constraint failed on the fields: ' + JSON.stringify(error.meta?.target));
      }
      this.logger.error('Error creating supply', error);
      throw error;
    }

  }

  async findAll(clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.supplies.findMany({ orderBy: { id: 'desc' } });
      if (!response || response.length === 0) {
        return { message: 'No supplies found', status: 404 };
      }
      return response;
    } catch (error) {
      this.logger.error('Error fetching supplies', error);
      throw error;
    }
  }

  async findOne(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.supplies.findUnique({ where: { id } });
      if (!response) return { message: 'Supply not found', status: 404 };
      return response;
    } catch (error) {
      this.logger.error(`Error fetching supply ${id}`, error);
      throw error;
    }
  }

  async update(id: number, updateSupplyDto: UpdateSupplyDto, clientId: number): Promise<any> {
    try {
      const exists = await this.findOne(id, clientId);
      if (exists?.status === 404) return { message: 'Supply not found', status: 409 };

      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const data = { ...updateSupplyDto };
      const response = await tenantDb.supplies.update({
        where: { id },
        data,
      });
      return response;
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new Error('Unique constraint failed on the fields: ' + JSON.stringify(error.meta?.target));
      }
      this.logger.error(`Error updating supply ${id}`, error);
      throw error;
    }
  }

  async remove(id: number, clientId: number): Promise<any> {
    try {
      const exists = await this.findOne(id, clientId);
      if (exists?.status === 404) return { message: 'Supply not found', status: 409 };

      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.supplies.delete({ where: { id } });
      return response;
    } catch (error) {
      this.logger.error(`Error deleting supply ${id}`, error);
      throw error;
    }
  }

  async findAllPaginated(
    filters: FilterSupplyDto,
    clientId: number,
    page = 1,
    limit = 10,
  ): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const result = await this.paginationSuppliesService.paginateSupplies({
        prisma: tenantDb,
        page,
        limit,
        filters,
        activatePaginated: filters?.activatePaginated,
      });

      return result;
    } catch (error) {
      this.logger.error('Error paginating supplies', error);
      throw error;
    }
  }
}
