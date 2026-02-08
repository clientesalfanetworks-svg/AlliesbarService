import { Injectable, Logger } from '@nestjs/common';
import { CreatePhysicalInventoryDto } from './dto/create-physical-inventory.dto';
import { UpdatePhysicalInventoryDto } from './dto/update-physical-inventory.dto';
import { FilterPhysicalInventoryDto } from './dto/filter-physical-inventory.dto';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { PaginationPhysicalInventoryService } from 'src/common/service/pagination/client/physical-inventory/pagination-physical-inventory.service';

@Injectable()
export class PhysicalInventoryService {
  private readonly logger = new Logger(PhysicalInventoryService.name);

  constructor(
    private tenantPrisma: TenantPrismaService,
    private paginationPhysicalInventoryService: PaginationPhysicalInventoryService,
  ) {}

  /**
   * Combines date (YYYY-MM-DD) and time (HH:mm) strings into a proper Date object
   * @param dateStr Date string in format YYYY-MM-DD
   * @param timeStr Time string in format HH:mm (optional, defaults to "00:00")
   * @returns Date object with combined date and time
   */
  private combineDateAndTime(dateStr: string, timeStr?: string): Date {
    const time = timeStr || '00:00';
    const dateTimeStr = `${dateStr}T${time}:00.000Z`;
    return new Date(dateTimeStr);
  }

  async create(
    createPhysicalInventoryDto: CreatePhysicalInventoryDto,
    clientId: number,
  ): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      
      // Ensure id_user is defined
      if (!createPhysicalInventoryDto.id_user) {
        throw new Error('id_user is required');
      }
      
      // Check if a record with the same id_bottle already exists
      const existingRecord = await tenantDb.physicalInventory.findFirst({
        where: { id_bottle: createPhysicalInventoryDto.id_bottle },
      });

      // If exists, update by adding the new quantity to existing quantity
      if (existingRecord) {
        const newQuantity = existingRecord.quantity + createPhysicalInventoryDto.quantity;
        const newCost = createPhysicalInventoryDto.cost ?? existingRecord.cost;
        const newTotalCost = newCost ? newQuantity * newCost : undefined;

        // Combine date and time for update
        const dateTime = this.combineDateAndTime(
          createPhysicalInventoryDto.date,
          createPhysicalInventoryDto.time,
        );

        const response = await tenantDb.physicalInventory.update({
          where: { id: existingRecord.id },
          data: {
            quantity: newQuantity,
            id_user: createPhysicalInventoryDto.id_user,
            date: dateTime,
            time: createPhysicalInventoryDto.time,
            ...(createPhysicalInventoryDto.cost !== undefined && { cost: createPhysicalInventoryDto.cost }),
            ...(newTotalCost !== undefined && { total_cost: newTotalCost }),
          },
          include: {
            bottle: true,
            user: {
              select: {
                id: true,
                name: true,
                lastName: true,
                email: true,
              },
            },
          },
        });
        return response;
      }

      // If doesn't exist, create new record
      // Combine date and time into a proper Date object for Prisma
      const dateTime = this.combineDateAndTime(
        createPhysicalInventoryDto.date,
        createPhysicalInventoryDto.time,
      );
      
      // Calculate total_cost if cost is provided
      const totalCost = createPhysicalInventoryDto.cost 
        ? createPhysicalInventoryDto.quantity * createPhysicalInventoryDto.cost
        : undefined;

      const data = {
        date: dateTime,
        time: createPhysicalInventoryDto.time,
        quantity: createPhysicalInventoryDto.quantity,
        id_bottle: createPhysicalInventoryDto.id_bottle,
        id_user: createPhysicalInventoryDto.id_user,
        ...(createPhysicalInventoryDto.cost !== undefined && { cost: createPhysicalInventoryDto.cost }),
        ...(totalCost !== undefined && { total_cost: totalCost }),
      };
      
      const response = await tenantDb.physicalInventory.create({ 
        data,
        include: {
          bottle: true,
          user: {
            select: {
              id: true,
              name: true,
              lastName: true,
              email: true,
            },
          },
        },
      });
      return response;
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new Error(
          'Unique constraint failed on the fields: ' +
            JSON.stringify(error.meta?.target),
        );
      }
      if (error.code === 'P2003') {
        throw new Error('Foreign key constraint failed. Check id_bottle and id_user.');
      }
      this.logger.error('Error creating physical inventory', error);
      throw error;
    }
  }

  async findAll(clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.physicalInventory.findMany({
        orderBy: { id: 'desc' },
        include: {
          bottle: true,
          user: {
            select: {
              id: true,
              name: true,
              lastName: true,
              email: true,
            },
          },
        },
      });
      if (!response || response.length === 0) {
        return { message: 'No physical inventory records found', status: 404 };
      }
      return response;
    } catch (error) {
      this.logger.error('Error fetching physical inventory records', error);
      throw error;
    }
  }

  async findOne(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.physicalInventory.findUnique({
        where: { id },
        include: {
          bottle: true,
          user: {
            select: {
              id: true,
              name: true,
              lastName: true,
              email: true,
            },
          },
        },
      });
      if (!response)
        return { message: 'Physical inventory record not found', status: 404 };
      return response;
    } catch (error) {
      this.logger.error(`Error fetching physical inventory record ${id}`, error);
      throw error;
    }
  }

  async update(
    id: number,
    updatePhysicalInventoryDto: UpdatePhysicalInventoryDto,
    clientId: number,
  ): Promise<any> {
    try {
      const exists = await this.findOne(id, clientId);
      if (exists?.status === 404)
        return { message: 'Physical inventory record not found', status: 409 };

      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      
      // Build update data object, only include defined fields
      const data: any = {};
      
      // Handle date conversion if date is being updated
      if (updatePhysicalInventoryDto.date !== undefined) {
        // Get the time value - either from the update DTO or from existing record
        const timeValue = updatePhysicalInventoryDto.time !== undefined 
          ? updatePhysicalInventoryDto.time 
          : exists.time;
        data.date = this.combineDateAndTime(updatePhysicalInventoryDto.date, timeValue);
      }
      
      if (updatePhysicalInventoryDto.time !== undefined) data.time = updatePhysicalInventoryDto.time;
      if (updatePhysicalInventoryDto.quantity !== undefined) data.quantity = updatePhysicalInventoryDto.quantity;
      if (updatePhysicalInventoryDto.id_bottle !== undefined) data.id_bottle = updatePhysicalInventoryDto.id_bottle;
      if (updatePhysicalInventoryDto.id_user !== undefined) data.id_user = updatePhysicalInventoryDto.id_user;
      if (updatePhysicalInventoryDto.cost !== undefined) data.cost = updatePhysicalInventoryDto.cost;

      // Recalculate total_cost if quantity or cost changed (using explicit null/undefined checks to handle 0 values)
      const finalQuantity = data.quantity !== undefined ? data.quantity : exists.quantity;
      const finalCost = data.cost !== undefined ? data.cost : exists.cost;
      if (finalQuantity != null && finalCost != null) {
        data.total_cost = Number(finalQuantity) * Number(finalCost);
      }
      
      const response = await tenantDb.physicalInventory.update({
        where: { id },
        data,
        include: {
          bottle: true,
          user: {
            select: {
              id: true,
              name: true,
              lastName: true,
              email: true,
            },
          },
        },
      });
      return response;
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new Error(
          'Unique constraint failed on the fields: ' +
            JSON.stringify(error.meta?.target),
        );
      }
      if (error.code === 'P2003') {
        throw new Error('Foreign key constraint failed. Check id_bottle and id_user.');
      }
      this.logger.error(`Error updating physical inventory record ${id}`, error);
      throw error;
    }
  }

  async remove(id: number, clientId: number): Promise<any> {
    try {
      const exists = await this.findOne(id, clientId);
      if (exists?.status === 404)
        return { message: 'Physical inventory record not found', status: 409 };

      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.physicalInventory.delete({ where: { id } });
      return response;
    } catch (error) {
      this.logger.error(`Error deleting physical inventory record ${id}`, error);
      throw error;
    }
  }

  async findAllPaginated(
    filters: FilterPhysicalInventoryDto,
    clientId: number,
    page = 1,
    limit = 10,
  ): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const result =
        await this.paginationPhysicalInventoryService.paginatePhysicalInventory({
          prisma: tenantDb,
          page,
          limit,
          filters,
          activatePaginated: filters?.activatePaginated,
        });

      return result;
    } catch (error) {
      this.logger.error('Error paginating physical inventory', error);
      throw error;
    }
  }
}
