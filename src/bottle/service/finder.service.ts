import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { PaginationBottleService } from "src/common/service/pagination/super-admin/bottle/paginate-bottle.service";
import { FilterBottleDto } from "src/bottle/dto/filter-bottle.dto";
import { PaginatedResponse } from "src/common/service/interfaces/pagination-service";

@Injectable()
export class BottleFinderService {
    private readonly logger = new Logger(BottleFinderService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly paginationBottleService: PaginationBottleService,
    ) { }

    /**
     * Paginated bottles with filters
     */
    async findBottlesPaginated(
        page = 1,
        limit = 10,
        filters?: FilterBottleDto,
        activatePaginated: boolean = true,
    ): Promise<PaginatedResponse<any>> {
        try {
            this.logger.log(`Paginating bottles page=${page} limit=${limit} activatePaginated=${activatePaginated} filters=${JSON.stringify(filters)}`);

            const result = await this.paginationBottleService.paginateBottle({
                prisma: this.prisma,
                page,
                limit,
                filters,
                activatePaginated,
            });

            return result;
        } catch (err) {
            this.logger.error(`Error paginating bottles: ${err?.message ?? err}`);
            throw err;
        }
    }
}