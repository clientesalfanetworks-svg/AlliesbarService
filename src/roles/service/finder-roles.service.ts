import { Injectable, Logger } from "@nestjs/common";
import { PaginatedResponse } from "src/common/service/interfaces/pagination-service";
import { TenantPrismaService } from "src/prisma/tenant-prisma.service";
import { FilterRoleDto } from "../dto/filter-role.dto";
import { PaginationRoleService } from "src/common/service/pagination/role/paginate-role.service";

@Injectable()
export class FinderRoleService {
    private readonly logger = new Logger(FinderRoleService.name);

    constructor(
        private readonly tenantPrisma: TenantPrismaService,
        private paginate: PaginationRoleService,
    ) { }

    async findAllPaginated(
        clientId: number,
        page: number = 1,
        limit: number = 10,
        filters: FilterRoleDto = {},
        activatePaginated: boolean = true
    ): Promise<PaginatedResponse<any>> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            // Obtener los datos paginados usando el servicio existente
            const paginatedResult = await this.paginate.paginateRole({
                prisma: tenantDb,
                page,
                limit,
                filters,
                activatePaginated
            });

            return paginatedResult;
        } catch (error) {
            this.logger.error(`Error al obtener roles paginados: ${error.message}`);
            throw error;
        }
    }

}