import { ConflictException, Injectable } from '@nestjs/common';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { CreateStationDto } from './dto/station.dto';
import { ExceptionService } from 'src/common/service/exception.service';
import { UpdateStationDTO } from './dto/update-station.dto';

@Injectable()
export class StationService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private exepcionService: ExceptionService,
  ) {}

  async findAllStations(clientId: number) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const stations = await tenantDb.typeStation.findMany({
        include: {
          _count: {
            select: {
              inventories: {
                where: {
                  NOT: {
                    OR: [
                      {
                        status: 'BROKEN',
                      },
                      {
                        status: 'FINISHED',
                      },
                      {
                        status: 'COURTESY',
                      },
                    ],
                  },
                },
              },
            },
          },
        },
      });
      return stations;
    } catch (error) {
      console.error(`Error al obtener estaciones: ${error.message}`);
      throw new Error(`Error al obtener estaciones: ${error.message}`);
    }
  }

  async findOneStation(id: number, clientId: number) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const station = await tenantDb.typeStation.findUnique({
        where: { id: id },
      });
      if (!station) {
        return { message: `Estación con ID ${id} no encontrada`, status: 404 };
      }
      return station;
    } catch (error) {
      console.error(`Error al obtener estación: ${error.message}`);
      throw new Error(`Error al obtener estación: ${error.message}`);
    }
  }

  async createStation(
    createStationDto: CreateStationDto,
    clientId: number,
    userId: number,
  ) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      // Verify if the station already exists
      const existingStation = await tenantDb.typeStation.findFirst({
        where: {
          type: createStationDto.type,
        },
      });

      if (existingStation) {
        throw new ConflictException('Station type already exists');
      }

      // Create the station
      const newStation = await tenantDb.typeStation.create({
        data: {
          type: createStationDto.type,
          days_attention: createStationDto.days_attention,
          shedule: createStationDto.shedule,
          id_user: userId,
        },
      });

      return newStation;
    } catch (error) {
      // Handle unique constraint violations and other errors
      return this.exepcionService.handleException(error, 'create', 'station');
    }
  }

  async updateStation(
    id: number,
    updateStationDto: UpdateStationDTO,
    clientId: number,
    userId: number,
  ) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const validateId = await this.findOneStation(id, clientId);
      if (validateId['status'] === 404) {
        return validateId;
      }
      const updatedStation = await tenantDb.typeStation.update({
        where: { id: id },
        data: {
          type: updateStationDto.type,
          days_attention: updateStationDto.days_attention,
          shedule: updateStationDto.shedule,
          id_user: userId,
        },
      });
      return updatedStation;
    } catch (error) {
      // Handle unique constraint violations and other errors
      return this.exepcionService.handleException(error, 'update', 'station');
    }
  }

  async deleteStation(id: number, clientId: number) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const validateId = await this.findOneStation(id, clientId);
      if (validateId['status'] === 404) {
        return validateId;
      }
      const deletedStation = await tenantDb.typeStation.delete({
        where: { id: id },
      });
      return deletedStation;
    } catch (error) {
      console.error(`Error al eliminar estación: ${error.message}`);
      throw new Error(`Error al eliminar estación: ${error.message}`);
    }
  }
}
