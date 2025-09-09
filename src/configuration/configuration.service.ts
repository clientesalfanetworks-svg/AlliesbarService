import { Injectable, Logger } from '@nestjs/common';
import { CreateConfigurationDto } from './dto/create-configuration.dto';
import { UpdateConfigurationDto } from './dto/update-configuration.dto';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';

@Injectable()
export class ConfigurationService {
  private readonly logger = new Logger(ConfigurationService.name);

  constructor(private tenantPrisma: TenantPrismaService) {}

  async create(createConfigurationDto: CreateConfigurationDto, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const data = { ...createConfigurationDto };
      const response = await tenantDb.configuration.create({ data });
      return response;
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new Error('Unique constraint failed on the fields: ' + JSON.stringify(error.meta?.target));
      }
      this.logger.error('Error creating configuration', error);
      throw error;
    }
  }

  async findAll(clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.configuration.findMany();
      if (!response || response.length === 0) {
        return { message: 'No configurations found', status: 404 };
      }
      return response;
    } catch (error) {
      this.logger.error('Error fetching configurations', error);
      throw error;
    }
  }

  async findOne(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.configuration.findUnique({ where: { id } });
      if (!response) return { message: 'Configuration not found', status: 404 };
      return response;
    } catch (error) {
      this.logger.error(`Error fetching configuration ${id}`, error);
      throw error;
    }
  }

  async update(id: number, updateConfigurationDto: UpdateConfigurationDto, clientId: number): Promise<any> {
    try {
      const exists = await this.findOne(id, clientId);
      if (exists?.status === 404) return { message: 'Configuration not found', status: 409 };

      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.configuration.update({
        where: { id },
        data: { ...updateConfigurationDto },
      });
      return response;
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new Error('Unique constraint failed on the fields: ' + JSON.stringify(error.meta?.target));
      }
      this.logger.error(`Error updating configuration ${id}`, error);
      throw error;
    }
  }

  async remove(id: number, clientId: number): Promise<any> {
    try {
      const exists = await this.findOne(id, clientId);
      if (exists?.status === 404) return { message: 'Configuration not found', status: 409 };

      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.configuration.delete({ where: { id } });
      return response;
    } catch (error) {
      this.logger.error(`Error deleting configuration ${id}`, error);
      throw error;
    }
  }
}