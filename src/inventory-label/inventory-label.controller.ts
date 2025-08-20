import { Controller, Get, NotFoundException, Param, ParseIntPipe, Query, Req, UseGuards, ValidationPipe } from '@nestjs/common';
import { InventoryLabelService } from './inventory-label.service';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { FilterLabelDto, PaginatedLabelQueryDto } from './dto/filter-label.dto';
import { FinderLabelService } from './service/finder-label.service';

@Controller('inventory-label')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class InventoryLabelController {
      constructor(
            private readonly inventoryLabelService: InventoryLabelService,
            private readonly finderLabelService: FinderLabelService
      ) { }

      @Get()
      async getAllInventoryLabels(@Req() req: any): Promise<any> {
            const clientId = req.user.clientId;
            const response = await this.inventoryLabelService.findAll(clientId);
            if (response.status === 404) {
                  throw new NotFoundException(response["message"]);
            }
            return response;
      }
      @Get('paginated')
      @ApiOperation({ summary: 'Obtener inventory labels paginados' })
      @ApiQuery({
            name: 'activatePaginated',
            required: false,
            type: Boolean,
            description: 'Si es false devuelve todos los registros sin paginación (por defecto true)',
      })
      async findPaginated(
            @Req() req: any,
            @Query(new ValidationPipe({ transform: true, whitelist: true }))
            queryParams: PaginatedLabelQueryDto,
            // activatePaginated will be taken from queryParams.activatePaginated if provided
      ) {
            const clientId = req.user.clientId;
            // build filters from queryParams
            const filters: FilterLabelDto = {
                  id: queryParams.id,
                  id_inventory: queryParams.id_inventory,
                  qr: queryParams.qr,
                  search: typeof queryParams.search === 'string' ? queryParams.search.trim() : queryParams.search,
                  activatePaginated: queryParams.activatePaginated,
            };

            // remove undefined keys
            Object.keys(filters).forEach((k) => (filters as any)[k] === undefined && delete (filters as any)[k]);

            const page = queryParams.page ?? 1;
            const limit = queryParams.limit ?? 10;
            const activatePaginated = queryParams.activatePaginated ?? true;

            return this.finderLabelService.findAllPaginated(clientId, page, limit, filters, activatePaginated);
      }

      @Get(':id')
      async getInventoryLabelById(@Req() req: any, @Param('id', ParseIntPipe) id: number): Promise<any> {
            const clientId = req.user.clientId;
            const response = await this.inventoryLabelService.findOne(id, clientId);
            if (response.status === 404) {
                  throw new NotFoundException(response["message"]);
            }
            return response;
      }
}
