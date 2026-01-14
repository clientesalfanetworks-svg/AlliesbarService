import {
  Body,
  Controller,
  FileTypeValidator,
  Get,
  MaxFileSizeValidator,
  Param,
  ParseBoolPipe,
  ParseFilePipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  ValidationPipe,
} from '@nestjs/common';
import CreateInventoryDto from './dto/createInventory.dto';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { ReadInventoryDto } from './dto/readInventory.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  FilterInventoryDto,
  PaginatedInventoryQueryDto,
} from './dto/filter-inventory.dto';
import { FinderInventoryService } from './service/finder.service';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';
import { RoleAccessGuard } from 'src/auth/guard/role-acces.guard';
import CheckoutInventoryDto from './dto/checkout-inventory.dto';
import RestoreInventoryDto from './dto/restore-inventory.dto';
import { BooleanTransformPipe } from 'src/pipe/boolean-transform/boolean-transform.pipe';
import { CheckoutBottleService } from './service/checkout-bottle.service';
import { DashboardService } from './service/dashboard.service';
import BrokenInventoryDto from './dto/broken-inventory.dto';
import CourtesyInventoryDto from './dto/courtesy-inventory.dto';
import AbandonedInventoryDto from './dto/abandoned-inventory.dto';

const RESOURCE_KEY: string = 'inventory';
enum ACTIONS {
  CREATE = 'create',
  READ = 'read',
  CHECKIN = 'checkin',
  BROKEN = 'broken',
  CHECKOUT = 'checkout',
  COURTESY = 'courtesy',
}

@Controller('inventory')
@UseGuards(JwtAuthGuard, RoleAccessGuard)
@ApiBearerAuth()
export class InventoryController {
  constructor(
    private readonly finderService: FinderInventoryService,
    private readonly inventoryService: InventoryService,
    private readonly checkoutBottleService: CheckoutBottleService,
    private readonly dashboardService: DashboardService
  ) { }

  @Post('create')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.CREATE })
  async createInventory(@Body() data: CreateInventoryDto, @Req() req) {
    const clientId = req.user.clientId;
    const userId = req.user.userId;
    return this.inventoryService.createInventoryBottle(data, clientId, userId);
  }
  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard data for the current user and client' })
  @ApiResponse({ status: 200, description: 'Dashboard data retrieved successfully' })
  async getDashboardData(@Req() req) {
    const { user } = req;
    return this.dashboardService.getInventoryDashboardData(user.userId, user.clientId);
  }

  @Get('metrics')
  @ApiOperation({ summary: 'Get additional metrics for the dashboard' })
  @ApiResponse({ status: 200, description: 'Additional metrics retrieved successfully' })
  async getAdditionalMetrics(@Req() req) {
    const { user } = req;
    return this.dashboardService.getAdditionalMetrics(user.userId, user.clientId);
  }
  @Get('paginated')
  @ApiOperation({
    summary: 'Obtener inventario con paginación y filtros opcionales',
  })
  @ApiQuery({
    name: 'activatePaginated',
    required: false,
    type: Boolean,
    description:
      'Si es false, devuelve todos los registros sin paginación. Por defecto: true',
  })
  @ApiQuery({
    name: 'lowStock',
    required: false,
    type: Boolean,
    description:
      'Si es false, devuelve todos los registros sin paginación. Por defecto: true',
  })
  @ApiQuery({
    name: 'goodLevel',
    required: false,
    type: Boolean,
    description:
      'Si es false, devuelve todos los registros sin paginación. Por defecto: true',
  })
  @ApiQuery({
    name: 'lowLevel',
    required: false,
    type: Boolean,
    description:
      'Si es false, devuelve todos los registros sin paginación. Por defecto: true',
  })
  @ApiQuery({
    name: 'criticalLevel',
    required: false,
    type: Boolean,
    description:
      'Si es false, devuelve todos los registros sin paginación. Por defecto: true',
  })
  @ApiQuery({
    name: 'abandoned',
    required: false,
    type: Boolean,
    description:
      'Filtra botellas abandonadas. Por defecto: false',
  })
  @ApiQuery({
    name: 'sortDescending',
    required: false,
    type: Boolean,
    description:
      'Ordenar alfabéticamente por nombre de botella. true = descendente (Z-A), false = ascendente (A-Z). Por defecto: false',
  })
  @ApiQuery({
    name: 'usage',
    required: false,
    type: Boolean,
    description:
      'Reporte de uso: obtener las 10 botellas más consumidas ordenadas de mayor a menor consumo. Contempla filtros de fechas, categoría y estación. Por defecto: false',
  })
  @ApiQuery({
    name: 'barcode',
    required: false,
    type: String,
    description:
      'Buscar inventarios por código de barras de la botella (ej: 7501055362820)',
  })
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  async findPaginated(
    @Req() req: any,
    @Query(new ValidationPipe({ transform: true, whitelist: true }))
    queryParams: PaginatedInventoryQueryDto,
    @Query('activatePaginated', new BooleanTransformPipe(true))
    activatePaginated: boolean,
    @Query('lowStock', new BooleanTransformPipe(false))
    lowStock: boolean,
    @Query('goodLevel', new BooleanTransformPipe(false))
    godlevel: boolean,
    @Query('lowLevel', new BooleanTransformPipe(false))
    lowLevel: boolean,
    @Query('criticalLevel', new BooleanTransformPipe(false))
    criticalLevel: boolean,
    @Query('abandoned', new BooleanTransformPipe(false))
    abandoned: boolean,
    @Query('sortDescending', new BooleanTransformPipe(false))
    sortDescending: boolean,
    @Query('usage', new BooleanTransformPipe(false))
    usage: boolean,
  ) {
    try {
      const clientId = req.user.clientId;
      // Construir el objeto de filtros
      const filters: FilterInventoryDto = {
        id_bottle: queryParams.id_bottle,
        id_station: queryParams.id_station,
        status: queryParams.status,
        statusCount: queryParams.statusCount,
        category: queryParams.category,
        discharge_date: queryParams.discharge_date,
        discharge_date_end: queryParams.discharge_date_end,
        search: queryParams.search?.trim(),
        invoice_number: queryParams.invoice_number?.trim(),
        barcode: queryParams.barcode?.trim(),
      };

      // Filtrar propiedades undefined
      Object.keys(filters).forEach(
        (key) => filters[key] === undefined && delete filters[key],
      );

      // // Obtener los datos paginados (usar el valor de queryParams.activatePaginated)
      // const activatePaginated = queryParams.activatePaginated ?? true;

      return await this.finderService.findAllPaginated(
        clientId,
        queryParams.page || 1,
        queryParams.limit || 10,
        filters,
        activatePaginated,
        lowStock,
        godlevel,
        lowLevel,
        criticalLevel,
        abandoned,
        sortDescending,
        usage
      );
    } catch (error) {
      console.error('Error in paginated inventory request:', error);
      throw new Error(
        `Error processing paginated inventory request: ${error.message}`,
      );
    }
  }

  @Patch('read/:id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.CHECKIN })
  async checkinInventory(
    @Body() data: ReadInventoryDto,
    @Req() req,
    @Param('id', new ParseIntPipe()) id: number,
  ) {
    const clientId = req.user.clientId;
    const userId = req.user.userId;
    return this.inventoryService.processReadBottle(id, data, clientId, userId);
  }

  // COURTESY

  @Patch('broken/:id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.BROKEN })
  @UseInterceptors(FileInterceptor('photo'))
  @ApiOperation({ summary: 'Mark bottle as broken from inventory' })
  @ApiResponse({ status: 200, description: 'Bottle marked as broken successfully' })
  @ApiResponse({ status: 404, description: 'Inventory not found' })
  @ApiResponse({ status: 422, description: 'Bottle is not eligible for broken status' })
  async brokenInventory(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10 MB
          new FileTypeValidator({ fileType: 'image/png|image/jpeg|image/jpg' }),
        ],
      }),
    )
    photo: Express.Multer.File,
    @Body() dto: BrokenInventoryDto,
    @Req() req,
    @Param('id', new ParseIntPipe()) id: number,
  ) {
    const clientId = req.user.clientId;
    const userId = req.user.userId;
    const data = {
      photo: photo,
      actionDateTime: dto.actionDateTime,
    };

    return this.inventoryService.processBrokenBottle(
      id,
      data,
      clientId,
      userId,
    );
  }

  @Patch('courtesy/:id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.COURTESY })
  @ApiOperation({ summary: 'Mark bottle as courtesy from inventory' })
  @ApiResponse({ status: 200, description: 'Bottle marked as courtesy successfully' })
  @ApiResponse({ status: 404, description: 'Inventory not found' })
  @ApiResponse({ status: 422, description: 'Bottle is not eligible for courtesy status' })
  async courtesyInventory(
    @Body() dto: CourtesyInventoryDto,
    @Req() req,
    @Param('id', new ParseIntPipe()) id: number,
  ) {
    const clientId = req.user.clientId;
    const userId = req.user.userId;
    return this.inventoryService.processCourtesyBottle(id, clientId, userId, dto.actionDateTime);
  }

  @Patch('abandoned/:id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.CHECKOUT })
  @ApiOperation({ summary: 'Mark bottle as abandoned from inventory' })
  @ApiResponse({ status: 200, description: 'Bottle marked as abandoned successfully' })
  @ApiResponse({ status: 404, description: 'Inventory not found' })
  @ApiResponse({ status: 422, description: 'Bottle is not eligible for abandoned status. Only checked out bottles can be marked as abandoned' })
  @ApiBearerAuth()
  async abandonedInventory(
    @Body() dto: AbandonedInventoryDto,
    @Req() req,
    @Param('id', new ParseIntPipe()) id: number,
  ) {
    const clientId = req.user.clientId;
    const userId = req.user.userId;
    return this.inventoryService.processAbandonedBottle(id, clientId, userId, dto.actionDateTime);
  }

  @Patch('checkout/:id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.CHECKOUT })
  async checkoutInventory(
    @Req() req,
    @Param('id', new ParseIntPipe()) id: number,
    @Body() body: CheckoutInventoryDto
  ) {
    const clientId = req.user.clientId;
    const userId = req.user.userId;
    return this.checkoutBottleService.processCheckoutBottle(id, clientId, userId, body);
  }

  @Patch("restore/:id")
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.CHECKIN })
  async restoreInventory(
    @Body() data: RestoreInventoryDto,
    @Req() req,
    @Param('id', new ParseIntPipe()) id: number,
  ) {
    const clientId = req.user.clientId;
    const userId = req.user.userId;
    return this.inventoryService.restoreBottle(id, clientId, userId, data);
  }


  @Get('by-tottle/:id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  @ApiQuery({
    name: 'latestOnly',
    required: false,
    type: Boolean,
    description:
      'Si es false, devuelve todos los registro de esa botella',
  })
  async getExistingBottleById(
    @Param('id', new ParseIntPipe()) id: number,
    @Req() req,
    @Query('latestOnly', new BooleanTransformPipe(false))
    latestOnly: boolean,
  ) {
    const clientId = req.user.clientId;
    return this.finderService.getExistingBottleById(id, clientId, !!latestOnly);
  }

  @Get('/:id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  async getInventoryById(
    @Param('id', new ParseIntPipe()) id: number,
    @Req() req,
  ) {
    const clientId = req.user.clientId;
    return this.finderService.getInventoryById(id, clientId);
  }


  @Get('actions/:id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  async getActionByInventory(
    @Param('id', new ParseIntPipe()) id: number,
    @Req() req,
  ) {
    const clientId = req.user.clientId;
    return this.finderService.getActionsByInventoryId(id, clientId);
  }
}
