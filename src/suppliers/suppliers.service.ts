import { Injectable, Logger } from '@nestjs/common';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { FilterSupplierDto } from './dto/filter-supplier.dto';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { PaginationSuppliersService } from 'src/common/service/pagination/client/suppliers/pagination-suppliers.service';

@Injectable()
export class SuppliersService {
  private readonly logger = new Logger(SuppliersService.name);

  constructor(
    private tenantPrisma: TenantPrismaService,
    private paginationSuppliersService: PaginationSuppliersService,
  ) {}

  async create(createSupplierDto: CreateSupplierDto, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const data = { ...createSupplierDto };
      const response = await tenantDb.suppliers.create({ data });
      return response;
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new Error('Unique constraint failed on the fields: ' + JSON.stringify(error.meta?.target));
      }
      this.logger.error('Error creating suppliers', error);
      throw error;
    }
  }

  async findAll(clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.suppliers.findMany({ orderBy: { id: 'desc' } });
      if (!response || response.length === 0) {
        return { message: 'No suppliers found', status: 404 };
      }
      return response;
    } catch (error) {
      this.logger.error('Error fetching suppliers', error);
      throw error;
    }
  }

  async findOne(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.suppliers.findUnique({ where: { id } });
      if (!response) return { message: 'Supplier not found', status: 404 };
      return response;
    } catch (error) {
      this.logger.error(`Error fetching suppliers ${id}`, error);
      throw error;
    }
  }

  async update(id: number, updateSupplierDto: UpdateSupplierDto, clientId: number): Promise<any> {
    try {
      const exists = await this.findOne(id, clientId);
      if (exists?.status === 404) return { message: 'Supplier not found', status: 409 };

      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.suppliers.update({
        where: { id },
        data: { ...updateSupplierDto },
      });
      return response;
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new Error('Unique constraint failed on the fields: ' + JSON.stringify(error.meta?.target));
      }
      this.logger.error(`Error updating suppliers ${id}`, error);
      throw error;
    }
  }

  async remove(id: number, clientId: number): Promise<any> {
    try {
      const exists = await this.findOne(id, clientId);
      if (exists?.status === 404) return { message: 'Supplier not found', status: 409 };

      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.suppliers.delete({ where: { id } });
      return response;
    } catch (error) {
      this.logger.error(`Error deleting suppliers ${id}`, error);
      throw error;
    }
  }

  async findAllPaginated(
    filters: FilterSupplierDto,
    clientId: number,
    page = 1,
    limit = 10,
  ): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const result = await this.paginationSuppliersService.paginateSuppliers({
        prisma: tenantDb,
        page,
        limit,
        filters,
        activatePaginated: filters?.activatePaginated,
      });

      return result;
    } catch (error) {
      this.logger.error('Error paginating suppliers', error);
      throw error;
    }
  }
}
