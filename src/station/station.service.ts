import { ConflictException, Injectable } from '@nestjs/common';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { CreateStationDto } from './dto/station.dto';
import { ExceptionService } from 'src/common/service/exception.service';

@Injectable()
export class StationService {
    constructor(
        private readonly tenantPrisma: TenantPrismaService,
        private exepcionService: ExceptionService
    ){}


    async createStation(createStationDto: CreateStationDto, clientId: number, userId: number) {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            // Verify if the station already exists
            const existingStation = await tenantDb.typeStation.findFirst({
                where: { 
                    type: createStationDto.type 
                },
                }
            )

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
}
