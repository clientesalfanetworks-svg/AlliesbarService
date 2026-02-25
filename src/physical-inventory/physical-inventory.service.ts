import { Injectable, Logger, BadRequestException, ConflictException } from '@nestjs/common';
import { CreatePhysicalInventoryDto } from './dto/create-physical-inventory.dto';
import { UpdatePhysicalInventoryDto } from './dto/update-physical-inventory.dto';
import { UpdateInventoryHeaderDto } from './dto/update-inventory-header.dto';
import { AddBottleToInventoryDto } from './dto/add-bottle-to-inventory.dto';
import { UpdateInventoryDetailDto } from './dto/update-inventory-detail.dto';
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

  /**
   * Generates a default name for the inventory based on date and baseline status
   * @param date Date string in format YYYY-MM-DD
   * @param isBaseline Whether this is a baseline inventory
   * @returns Generated inventory name
   */
  private generateInventoryName(date: string, isBaseline: boolean): string {
    if (isBaseline) {
      return `Inventario Base - ${date}`;
    }
    return `Inventario Físico - ${date}`;
  }

  /**
   * Creates a new physical inventory with header and details
   */
  async create(
    createPhysicalInventoryDto: CreatePhysicalInventoryDto,
    clientId: number,
  ): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      
      // Ensure id_user is defined
      if (!createPhysicalInventoryDto.id_user) {
        throw new BadRequestException('id_user is required');
      }

      // Ensure id_station is defined
      if (!createPhysicalInventoryDto.id_station) {
        throw new BadRequestException('id_station is required');
      }

      // Validate details array
      if (!createPhysicalInventoryDto.details || createPhysicalInventoryDto.details.length === 0) {
        throw new BadRequestException('At least one detail is required');
      }

      // If is_baseline is true, check if there's already a baseline inventory
      if (createPhysicalInventoryDto.is_baseline) {
        const existingBaseline = await tenantDb.physicalInventory.findFirst({
          where: { is_baseline: true },
        });

        if (existingBaseline) {
          throw new ConflictException('A baseline inventory already exists. Only one baseline inventory is allowed per client.');
        }
      }

      // Generate name if not provided
      const inventoryName = createPhysicalInventoryDto.name || 
        this.generateInventoryName(
          createPhysicalInventoryDto.date, 
          createPhysicalInventoryDto.is_baseline || false
        );

      // Combine date and time into a proper Date object
      const dateTime = this.combineDateAndTime(
        createPhysicalInventoryDto.date,
        createPhysicalInventoryDto.time,
      );

      // Create header with details in a transaction
      const response = await tenantDb.$transaction(async (tx) => {
        // Create the header
        const header = await tx.physicalInventory.create({
          data: {
            name: inventoryName,
            date: dateTime,
            time: createPhysicalInventoryDto.time,
            is_baseline: createPhysicalInventoryDto.is_baseline || false,
            id_user: createPhysicalInventoryDto.id_user!,
            id_station: createPhysicalInventoryDto.id_station!,
          },
        });

        // Create the details
        const detailsData = createPhysicalInventoryDto.details.map((detail) => {
          const totalCost = detail.cost && detail.quantity ? detail.quantity * detail.cost : undefined;
          return {
            id_physical_inventory: header.id,
            id_bottle: detail.id_bottle!,
            quantity: detail.quantity!,
            ...(detail.cost !== undefined && { cost: detail.cost }),
            ...(totalCost !== undefined && { total_cost: totalCost }),
          };
        });

        await tx.physicalInventoryDetail.createMany({
          data: detailsData,
        });

        // Return the complete header with details
        return await tx.physicalInventory.findUnique({
          where: { id: header.id },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                lastName: true,
                email: true,
              },
            },
            details: {
              include: {
                bottle: true,
              },
            },
          },
        });
      });

      return response;
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new ConflictException(
          'Unique constraint failed: ' + JSON.stringify(error.meta?.target),
        );
      }
      if (error.code === 'P2003') {
        throw new BadRequestException('Foreign key constraint failed. Check id_bottle and id_user.');
      }
      this.logger.error('Error creating physical inventory', error);
      throw error;
    }
  }

  /**
   * Get all physical inventories (headers only)
   */
  async findAll(clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.physicalInventory.findMany({
        orderBy: { id: 'desc' },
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
          details: {
            include: {
              bottle: true,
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

  /**
   * Get a single physical inventory by ID with all details
   */
  async findOne(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.physicalInventory.findUnique({
        where: { id },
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
          details: {
            include: {
              bottle: true,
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

  /**
   * Update only header fields (name, date, time, is_baseline, id_station)
   */
  async updateHeader(
    id: number,
    updateHeaderDto: UpdateInventoryHeaderDto,
    clientId: number,
  ): Promise<any> {
    try {
      const exists = await this.findOne(id, clientId);
      if (exists?.status === 404)
        return { message: 'Physical inventory record not found', status: 409 };

      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      // If trying to set is_baseline to true, check no other baseline exists
      if (updateHeaderDto.is_baseline === true && !exists.is_baseline) {
        const existingBaseline = await tenantDb.physicalInventory.findFirst({
          where: { 
            is_baseline: true,
            id: { not: id },
          },
        });

        if (existingBaseline) {
          throw new ConflictException('A baseline inventory already exists. Only one baseline inventory is allowed per client.');
        }
      }

      // Build update data for header
      const headerData: any = {};
      
      if (updateHeaderDto.name !== undefined) headerData.name = updateHeaderDto.name;
      
      if (updateHeaderDto.date !== undefined) {
        const timeValue = updateHeaderDto.time !== undefined 
          ? updateHeaderDto.time 
          : exists.time;
        headerData.date = this.combineDateAndTime(updateHeaderDto.date, timeValue);
      }
      
      if (updateHeaderDto.time !== undefined) headerData.time = updateHeaderDto.time;
      if (updateHeaderDto.is_baseline !== undefined) headerData.is_baseline = updateHeaderDto.is_baseline;
      if (updateHeaderDto.id_station !== undefined) headerData.id_station = updateHeaderDto.id_station;

      if (Object.keys(headerData).length === 0) {
        throw new BadRequestException('No fields to update');
      }

      const response = await tenantDb.physicalInventory.update({
        where: { id },
        data: headerData,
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
      });

      return response;
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new ConflictException(
          'Unique constraint failed: ' + JSON.stringify(error.meta?.target),
        );
      }
      if (error.code === 'P2003') {
        throw new BadRequestException('Foreign key constraint failed. Check id_station.');
      }
      this.logger.error(`Error updating inventory header ${id}`, error);
      throw error;
    }
  }

  /**
   * Add a new bottle to an existing inventory
   * Validates if bottle already exists in the inventory
   */
  async addBottleToInventory(
    inventoryId: number,
    addBottleDto: AddBottleToInventoryDto,
    clientId: number,
  ): Promise<any> {
    try {
      const exists = await this.findOne(inventoryId, clientId);
      if (exists?.status === 404)
        return { message: 'Physical inventory record not found', status: 409 };

      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      // Check if bottle already exists in this inventory
      const existingDetail = await tenantDb.physicalInventoryDetail.findFirst({
        where: {
          id_physical_inventory: inventoryId,
          id_bottle: addBottleDto.id_bottle,
        },
        include: {
          bottle: {
            select: {
              name: true,
            },
          },
        },
      });

      if (existingDetail) {
        return {
          message: `La botella "${existingDetail.bottle.name}" ya existe en este inventario. Por favor busque y verifique su cantidad actual.`,
          status: 409,
          existingDetail: {
            id: existingDetail.id,
            id_bottle: existingDetail.id_bottle,
            bottle_name: existingDetail.bottle.name,
            current_quantity: existingDetail.quantity,
            current_cost: existingDetail.cost,
          },
        };
      }

      // Calculate total cost
      const totalCost = addBottleDto.cost && addBottleDto.quantity 
        ? addBottleDto.quantity * addBottleDto.cost 
        : undefined;

      // Add new bottle to inventory
      const newDetail = await tenantDb.physicalInventoryDetail.create({
        data: {
          id_physical_inventory: inventoryId,
          id_bottle: addBottleDto.id_bottle,
          quantity: addBottleDto.quantity,
          ...(addBottleDto.cost !== undefined && { cost: addBottleDto.cost }),
          ...(totalCost !== undefined && { total_cost: totalCost }),
        },
        include: {
          bottle: true,
        },
      });

      return newDetail;
    } catch (error: any) {
      if (error.code === 'P2003') {
        throw new BadRequestException('Foreign key constraint failed. Check id_bottle exists.');
      }
      this.logger.error(`Error adding bottle to inventory ${inventoryId}`, error);
      throw error;
    }
  }

  /**
   * Update a specific inventory detail (quantity or cost)
   * Automatically recalculates total_cost
   */
  async updateInventoryDetail(
    detailId: number,
    updateDetailDto: UpdateInventoryDetailDto,
    clientId: number,
  ): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      // Get existing detail
      const existingDetail = await tenantDb.physicalInventoryDetail.findUnique({
        where: { id: detailId },
      });

      if (!existingDetail) {
        return { message: 'Inventory detail not found', status: 404 };
      }

      if (Object.keys(updateDetailDto).length === 0) {
        throw new BadRequestException('No fields to update');
      }

      // Build update data
      const updateData: any = {};
      
      const newQuantity = updateDetailDto.quantity !== undefined 
        ? updateDetailDto.quantity 
        : existingDetail.quantity;
      
      const newCost = updateDetailDto.cost !== undefined 
        ? updateDetailDto.cost 
        : existingDetail.cost;

      if (updateDetailDto.quantity !== undefined) updateData.quantity = updateDetailDto.quantity;
      if (updateDetailDto.cost !== undefined) updateData.cost = updateDetailDto.cost;

      // Recalculate total_cost
      if (newCost !== null && newQuantity !== null) {
        updateData.total_cost = newQuantity * newCost;
      }

      const updated = await tenantDb.physicalInventoryDetail.update({
        where: { id: detailId },
        data: updateData,
        include: {
          bottle: true,
        },
      });

      return updated;
    } catch (error: any) {
      this.logger.error(`Error updating inventory detail ${detailId}`, error);
      throw error;
    }
  }

  /**
   * Delete a specific bottle/detail from an inventory
   */
  async removeBottleFromInventory(
    detailId: number,
    clientId: number,
  ): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const existingDetail = await tenantDb.physicalInventoryDetail.findUnique({
        where: { id: detailId },
        include: {
          bottle: {
            select: {
              name: true,
            },
          },
        },
      });

      if (!existingDetail) {
        return { message: 'Inventory detail not found', status: 404 };
      }

      await tenantDb.physicalInventoryDetail.delete({
        where: { id: detailId },
      });

      return {
        message: `Bottle "${existingDetail.bottle.name}" removed from inventory successfully`,
        deletedDetail: {
          id: existingDetail.id,
          id_bottle: existingDetail.id_bottle,
          bottle_name: existingDetail.bottle.name,
        },
      };
    } catch (error) {
      this.logger.error(`Error removing bottle from inventory (detail ${detailId})`, error);
      throw error;
    }
  }

  /**
   * Update a physical inventory header and optionally its details
   * @deprecated Use specific methods: updateHeader, addBottleToInventory, updateInventoryDetail, removeBottleFromInventory
   */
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

      // If trying to set is_baseline to true, check no other baseline exists
      if (updatePhysicalInventoryDto.is_baseline === true && !exists.is_baseline) {
        const existingBaseline = await tenantDb.physicalInventory.findFirst({
          where: { 
            is_baseline: true,
            id: { not: id },
          },
        });

        if (existingBaseline) {
          throw new ConflictException('A baseline inventory already exists. Only one baseline inventory is allowed per client.');
        }
      }

      // Build update data for header
      const headerData: any = {};
      
      if (updatePhysicalInventoryDto.name !== undefined) headerData.name = updatePhysicalInventoryDto.name;
      
      if (updatePhysicalInventoryDto.date !== undefined) {
        const timeValue = updatePhysicalInventoryDto.time !== undefined 
          ? updatePhysicalInventoryDto.time 
          : exists.time;
        headerData.date = this.combineDateAndTime(updatePhysicalInventoryDto.date, timeValue);
      }
      
      if (updatePhysicalInventoryDto.time !== undefined) headerData.time = updatePhysicalInventoryDto.time;
      if (updatePhysicalInventoryDto.is_baseline !== undefined) headerData.is_baseline = updatePhysicalInventoryDto.is_baseline;
      if (updatePhysicalInventoryDto.id_station !== undefined) headerData.id_station = updatePhysicalInventoryDto.id_station;

      // Execute update in transaction
      const response = await tenantDb.$transaction(async (tx) => {
        // Update header if there's data to update
        if (Object.keys(headerData).length > 0) {
          await tx.physicalInventory.update({
            where: { id },
            data: headerData,
          });
        }

        // Update details if provided
        if (updatePhysicalInventoryDto.details && updatePhysicalInventoryDto.details.length > 0) {
          // Delete existing details
          await tx.physicalInventoryDetail.deleteMany({
            where: { id_physical_inventory: id },
          });

          // Create new details
          const detailsData = updatePhysicalInventoryDto.details.map((detail) => {
            const totalCost = detail.cost && detail.quantity ? detail.quantity * detail.cost : undefined;
            return {
              id_physical_inventory: id,
              id_bottle: detail.id_bottle!,
              quantity: detail.quantity!,
              ...(detail.cost !== undefined && { cost: detail.cost }),
              ...(totalCost !== undefined && { total_cost: totalCost }),
            };
          });

          await tx.physicalInventoryDetail.createMany({
            data: detailsData,
          });
        }

        // Return updated record with details
        return await tx.physicalInventory.findUnique({
          where: { id },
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
            details: {
              include: {
                bottle: true,
              },
            },
          },
        });
      });

      return response;
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new ConflictException(
          'Unique constraint failed: ' + JSON.stringify(error.meta?.target),
        );
      }
      if (error.code === 'P2003') {
        throw new BadRequestException('Foreign key constraint failed. Check id_bottle.');
      }
      this.logger.error(`Error updating physical inventory record ${id}`, error);
      throw error;
    }
  }

  /**
   * Delete a physical inventory and all its details (cascade)
   */
  async remove(id: number, clientId: number): Promise<any> {
    try {
      const exists = await this.findOne(id, clientId);
      if (exists?.status === 404)
        return { message: 'Physical inventory record not found', status: 409 };

      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      
      // Cascade delete is handled by Prisma schema (onDelete: Cascade)
      const response = await tenantDb.physicalInventory.delete({ 
        where: { id },
        include: {
          details: true,
        },
      });
      
      return response;
    } catch (error) {
      this.logger.error(`Error deleting physical inventory record ${id}`, error);
      throw error;
    }
  }

  /**
   * Paginated list of physical inventories with filters
   */
  async findAllPaginated(
    filters: FilterPhysicalInventoryDto,
    clientId: number,
    page = 1,
    limit = 10,
    activatePaginated:boolean = true,

  ): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const result =
        await this.paginationPhysicalInventoryService.paginatePhysicalInventory({
          prisma: tenantDb,
          page,
          limit,
          filters,
          activatePaginated
        });

      return result;
    } catch (error) {
      this.logger.error('Error paginating physical inventory', error);
      throw error;
    }
  }
}
