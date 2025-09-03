import { Injectable, Logger } from '@nestjs/common';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { PaginationEventService } from 'src/common/service/pagination/client/event/pagiante-event.service';
import { FilterEventDto } from './dto/filter-event.dto';

@Injectable()
export class EventService {
  constructor(
    private tenantPrisma: TenantPrismaService,
    private paginationEventService: PaginationEventService
  ) { }

  private readonly logger = new Logger(EventService.name);
  async create(createEventDto: CreateEventDto, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const data = {
        ...createEventDto,
        date: new Date(createEventDto.date)
      }
      const response = await tenantDb.event.create({ data: data });
      return response;
    } catch (error) {
      if (error.code === 'P2002') {
        throw new Error('Unique constraint failed on the fields: ' + JSON.stringify(error.meta.target));
      }
      throw error;
    }
  }

  async findAll(clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.event.findMany();
      console.log(response)
      if (response.length === 0) {
        return { message: 'No events found', status: 404 };
      }
      return response;
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async findOne(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.event.findUnique({ where: { id } });
      if (!response) {
        return { message: 'Event not found', status: 404 };
      }
      return response;
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async update(id: number, updateEventDto: UpdateEventDto, clientId: number): Promise<any> {
    try {
      const validateId = await this.findOne(id, clientId)
      if (validateId?.status === 404) {
        return { message: "Event not found ", status: 409 }
      }
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId)
      const data = {
        ...updateEventDto,
        date: updateEventDto.date ? new Date(updateEventDto.date) : undefined
      }

      const response = await tenantDb.event.update({
        where: {
          id
        },
        data: data
      })
      return response;
    } catch (error) {
      console.error(error)
      throw error;
    }
  }

  async remove(id: number, clienId: number): Promise<any> {
    try {
      const validateId = await this.findOne(id, clienId)
      if (validateId?.status === 404) {
        return { message: "Event not found ", status: 409 }
      }
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clienId)
      const response = await tenantDb.event.delete({ where: { id } })
      return response
    } catch (error) {
      console.error(error)
      throw error
    }
  }
  
  async findAllPaginated(
    filters: FilterEventDto,
    clientId: number,
    page: number = 1,
    limit: number = 10
  ): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const result = await this.paginationEventService.paginateEvent({
        prisma: tenantDb,
        page,
        limit,
        filters,
        activatePaginated: true
      });

      return result;
    } catch (error) {
      this.logger.error(`Error fetching paginated events: ${error.message}`);
      throw error;
    }
  }
}
