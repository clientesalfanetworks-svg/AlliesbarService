import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request, Query,
  BadRequestException,
  NotFoundException,
  ValidationPipe
} from '@nestjs/common';
import { ClientBottleService } from './service/client-bottle.service';
import { CreateClientBottleDto } from './dto/create-client-bottle.dto';
import { UpdateClientBottleDto } from './dto/update-client-bottle.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { RolesGuard } from 'src/auth/guard/role.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { BottleSyncService } from './sync/bottle-sync.service';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';

const RESOURCE_KEY = 'bottle';
enum ACTIONS {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  SYNC = 'synchronize',
}
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { FinderClientBottleService } from './service/finder.service';
import { LookupUpcDto } from './dto/lookup-upc.dto';
import { PaginatedClientBottleQueryDto } from 'src/client-bottle/dto/filter-client-bottle.dto';
import { FilterClientBottleDto } from 'src/client-bottle/dto/filter-client-bottle.dto';
import { BooleanTransformPipe } from 'src/pipe/boolean-transform/boolean-transform.pipe';

@Controller('client-bottle')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ClientBottleController {
  constructor(
    private readonly clientBottleService: ClientBottleService,
    private readonly bottleSyncService: BottleSyncService,
    private readonly finderService: FinderClientBottleService
  ) { }

  @Post()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.CREATE,
  })
  @UseGuards(RolesGuard)
  async create(
    @Body() createClientBottleDto: CreateClientBottleDto,
    @Request() req,
  ) {
    const clientId = req.user.clientId;
    const userId = req.user.userId;
    // Crear botella usando el clientId del token
    return await this.clientBottleService.create(
      createClientBottleDto,
      clientId,
      userId,
    );
  }

  @Post('lookup-upc')
  async lookupUpc(@Body() body: LookupUpcDto) {
    const response = await this.finderService.findBottleByUpc(body.upc);
    if (response['statusCode'] === 400) {
      throw new BadRequestException(response['body']);
    } else if (response['statusCode'] === 404) {
      throw new NotFoundException(response);
    }
    return response;
  }

  @Get()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  async findAll(@Request() req, @Query() query) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;
    const { skip, take, filter } = query;

    return await this.clientBottleService.findAll(clientId, {
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined,
      filter: filter ? JSON.parse(filter) : {},
    });
  }

  @Get('paginated')
  @ApiOperation({ summary: 'Obtener botellas del cliente (paginado y filtros)' })
  @ApiQuery({
    name: 'activatePaginated',
    required: false,
    type: Boolean,
    description: 'Si es false devuelve todos los registros sin paginación (por defecto true)',
  })
  @ApiQuery({
    name: 'isIventory',
    required: false,
    type: Boolean,
    description:
      'Si es true devuelve solo las botellas que están en inventario del cliente (por defecto false)',
  })
  async findPaginated(
    @Request() req,
    @Query('isIventory', new BooleanTransformPipe(false))
    isIventory: boolean,
    @Query(new ValidationPipe({ transform: true, whitelist: true }))
    queryParams: PaginatedClientBottleQueryDto,
  ) {
    const clientId = req.user.clientId;

    const filters: FilterClientBottleDto = {
      id: queryParams.id,
      id_user: queryParams.id_user,
      name: queryParams.name,
      brand: queryParams.brand,
      type: queryParams.type,
      category: queryParams.category,
      color: queryParams.color,
      barcode: queryParams.barcode,
      search: typeof queryParams.search === 'string' ? queryParams.search.trim() : queryParams.search,
      activatePaginated: queryParams.activatePaginated,
    };

    // eliminar claves undefined
    Object.keys(filters).forEach((k) => (filters as any)[k] === undefined && delete (filters as any)[k]);

    const page = queryParams.page ?? 1;
    const limit = queryParams.limit ?? 10;
    const activatePaginated = queryParams.activatePaginated ?? true;

    return this.finderService.findClientBottlesPaginated(
      clientId,
      page,
      limit,
      filters,
      activatePaginated,
      isIventory
    );
  }

  @Get(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  async findOne(@Param('id') id: string, @Request() req) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;

    return await this.clientBottleService.findOne(+id, clientId);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  // @UseGuards(RolesGuard)
  // @Roles('ADMIN', 'MANAGER','SUPER_ADMIN') // Solo admin o manager pueden actualizar
  async update(
    @Param('id') id: string,
    @Body() updateClientBottleDto: UpdateClientBottleDto,
    @Request() req,
  ) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;

    return await this.clientBottleService.update(
      +id,
      updateClientBottleDto,
      clientId,
    );
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.DELETE,
  })
  @Roles('ADMIN', 'MANAGER') // Solo admin o manager pueden eliminar
  async remove(@Param('id') id: string, @Request() req) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;

    return await this.clientBottleService.remove(+id, clientId);
  }

  @Post('sync')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.SYNC,
  })
  @ApiOperation({ summary: 'Iniciar sincronización de botellas en segundo plano' })
  @ApiResponse({ status: 202, description: 'Sincronización iniciada' })
  async syncBottles(
    @Request() req,
    @Body() options: { onlyActive?: boolean; selectedIds?: number[] },
  ) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;
    const userId = req.user.userId;

    return await this.bottleSyncService.syncBottlesToClient(
      clientId,
      userId,
      options,
    );
  }

  @Get('sync-status/:jobId')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  @ApiOperation({ summary: 'Consultar estado de una sincronización' })
  async getSyncStatus(@Param('jobId') jobId: string) {
    return await this.bottleSyncService.getSyncStatus(jobId);
  }
}
