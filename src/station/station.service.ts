import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { CreateStationDto } from './dto/station.dto';
import { ExceptionService } from 'src/common/service/exception.service';
import { UpdateStationDTO } from './dto/update-station.dto';
import { UpdateSettingsBottleDto } from './dto/update-setting.dto';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';

@Injectable()
export class StationService {
  private readonly logger = new Logger(StationService.name);

  private creationProgress = new Map<string, any>();

  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private exepcionService: ExceptionService,
    @InjectQueue('station-create') private stationCreateQueue: Queue, // <-- inyectada
  ) { }

  async findAllStations(clientId: number) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const stations = await tenantDb.typeStation.findMany({
        include: {
          _count: {
            select: {
              inventories: {
                where: {

                  OR: [
                    {
                      status: 'CHECK_OUT',
                    },
                    {
                      status: 'CHECK_IN',
                    },
                    {
                      status: 'NEW',
                    },
                  ],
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

  async findOneStation(id: number, clientId: number):Promise<any> {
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
      throw new Error(`Error to get station: ${error.message}`);
    }
  }

  async findSettingsBottle(id: number, clientId: number) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const stationDb = await tenantDb.typeStation.findFirst({
        where: {
          id,
        },
      });

      if (!stationDb) {
        throw new NotFoundException(`Station with ID: ${id} not found`);
      }

      const settings = await tenantDb.bottleConfigStation.findMany({
        where: {
          id_type_station: id,
        },
        include: {
          bottleClient: {
            select: {
              name: true,
              photo: true,
            },
          },
        },
      });
      return settings;
    } catch (error) {
      console.error(
        `Error al obtener las configuraciones de las botellas en la estacion: ${error.message}`,
      );
      throw new Error(
        `Error to get settings bottles from Statio: ${error.message}`,
      );
    }
  }

  async updateSettingsStation(
    id: number,
    clientId: number,
    data: UpdateSettingsBottleDto,
  ) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const stationDb = await tenantDb.typeStation.findFirst({
        where: {
          id,
        },
      });

      if (!stationDb) {
        throw new NotFoundException(`Station with ID: ${id} not found`);
      }

      for (const settingDto of data.data) {
        const settingDb = await tenantDb.bottleConfigStation.findFirst({
          where: {
            id: settingDto.id,
          },
        });

        if (!settingDb) {
          throw new NotFoundException(
            `Not found setting with id: ${settingDto.id}`,
          );
        }

        await tenantDb.bottleConfigStation.update({
          where: {
            id: settingDto.id,
          },
          data: {
            min_stock: settingDto.min_stock,
          },
        });
      }
      return { message: 'Settings updated successfully', status: 200 };
    } catch (error) {
      console.error(
        `Error al obtener las configuraciones de las botellas en la estacion: ${error.message}`,
      );
      throw new Error(
        `Error to get settings bottles from Statio: ${error.message}`,
      );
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

      // Create the station (no creamos aquí los bottleConfigStation)
      const newStation = await tenantDb.typeStation.create({
        data: {
          type: createStationDto.type,
          days_attention: createStationDto.days_attention,
          shedule: createStationDto.shedule,
          id_user: userId,
          is_active: createStationDto.is_active ?? true,
        },
      });

      // Encolar la creación de configuraciones por botella en background
      const jobId = `create-station-${clientId}-${newStation.id}-${Date.now()}`;
      await this.stationCreateQueue.add(
        'create-station',
        {
          clientId,
          userId,
          stationId: newStation.id,
          jobId,
        },
        {
          jobId,
          attempts: 3,
          removeOnComplete: true,
          removeOnFail: false,
        },
      );

      this.logger?.log?.(`Station creation enqueued (jobId: ${jobId})`);

      // Devolver la estación creada y el jobId para seguimiento
      return { station: newStation, jobId, status: 'PENDING' };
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

      const dataToUpdate: any = {};

      if (updateStationDto.type !== undefined) {
        dataToUpdate.type = updateStationDto.type;
      }

      if (updateStationDto.days_attention !== undefined) {
        dataToUpdate.days_attention = updateStationDto.days_attention;
      }

      if (updateStationDto.shedule !== undefined) {
        dataToUpdate.shedule = updateStationDto.shedule;
      }

      if (updateStationDto.is_active !== undefined) {
        dataToUpdate.is_active = updateStationDto.is_active;
      }

      dataToUpdate.id_user = userId;

      if (updateStationDto.is_active === false) {
        const activeInventories =
          await tenantDb.bottleConfigStation.findMany({
            where: {
              id_type_station: id,
              min_stock: { gt: 0 },
            },
          });
        if (activeInventories.length > 0) {
          return {
            message: `Not able to deactivate station with active bottle configurations.`,
            status: 400,
          };
        }
      }

      const updatedStation = await tenantDb.typeStation.update({
        where: { id: id },
        data: dataToUpdate,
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
