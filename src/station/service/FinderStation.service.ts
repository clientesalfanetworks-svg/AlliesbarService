import { Injectable, Logger } from "@nestjs/common";
import { PaginatedResponse } from "src/common/service/interfaces/pagination-service";
import { TenantPrismaService } from "src/prisma/tenant-prisma.service";
import { FilterStationDto } from "../dto/filter-stations.dto";
import { PaginationStationService } from "src/common/service/pagination/client/station/paginate-station.service";

@Injectable()
export class FinderStationService {
    private readonly logger = new Logger(FinderStationService.name);

    constructor(
        private readonly tenantPrisma: TenantPrismaService,
        private paginate: PaginationStationService,
    ) { }

    async findAllPaginated(
        clientId: number,
        page: number = 1,
        limit: number = 10,
        filters: FilterStationDto = {},
        activatePaginated: boolean = true
    ): Promise<PaginatedResponse<any>> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            // Obtener los datos paginados usando el servicio existente
            const paginatedResult = await this.paginate.paginateStation({
                prisma: tenantDb,
                page,
                limit,
                filters,
                activatePaginated
            });


            return paginatedResult;
        } catch (error) {
            this.logger.error(`Error al obtener stations paginado: ${error.message}`);
            throw error;
        }
    }


    async findSettingsPaginated(
        clientId: number,
        id_station: number,
        page: number = 1,
        limit: number = 10,
        filters: FilterStationDto = {},
        activatePaginated: boolean = true
    ): Promise<PaginatedResponse<any>> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
            filters['id'] = id_station;
            // Obtener los datos paginados usando el servicio existente
            const paginatedResult = await this.paginate.paginateSettingsStation({
                prisma: tenantDb,
                page,
                limit,
                filters,
                activatePaginated
            });

            return paginatedResult;
        } catch (error) {
            this.logger.error(`Error al obtener stations paginado: ${error.message}`);
            throw error;
        }
    }

}