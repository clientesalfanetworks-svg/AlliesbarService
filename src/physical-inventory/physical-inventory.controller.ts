import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  ParseIntPipe,
  Query,
  ValidationPipe,
} from '@nestjs/common';
import { ApiQuery, ApiOperation, ApiResponse, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PhysicalInventoryService } from './physical-inventory.service';
import { CreatePhysicalInventoryDto } from './dto/create-physical-inventory.dto';
import { UpdatePhysicalInventoryDto } from './dto/update-physical-inventory.dto';
import {
  FilterPhysicalInventoryDto,
  PaginatedPhysicalInventoryQueryDto,
} from './dto/filter-physical-inventory.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';

const RESOURCE_KEY = 'physical-inventory';

enum ACTIONS {
  CREATE = 'create',
  UPDATE = 'update',
  READ = 'read',
  DELETE = 'delete',
}

@ApiTags('physical-inventory')
@Controller('physical-inventory')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PhysicalInventoryController {
  constructor(
    private readonly physicalInventoryService: PhysicalInventoryService,
  ) {}

  @Post()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.CREATE,
  })
  @ApiOperation({ summary: 'Create a new physical inventory record' })
  create(@Body() createPhysicalInventoryDto: CreatePhysicalInventoryDto, @Req() req: any) {
    const userId = req.user.userId;
    createPhysicalInventoryDto.id_user = userId;
    return this.physicalInventoryService.create(
      createPhysicalInventoryDto,
      req.user.clientId,
    );
  }

  @Get()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  @ApiOperation({ summary: 'Get all physical inventory records' })
  findAll(@Req() req: any) {
    return this.physicalInventoryService.findAll(req.user.clientId);
  }

  @Get('paginated')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  @ApiOperation({ summary: 'Get paginated physical inventory records' })
  @ApiQuery({
    name: 'activatePaginated',
    required: false,
    type: Boolean,
    description: 'If false returns all records without pagination (default true)',
  })
  @ApiResponse({ status: 200, description: 'Paginated list' })
  async findPaginated(
    @Req() req: any,
    @Query(new ValidationPipe({ transform: true, whitelist: true }))
    query: PaginatedPhysicalInventoryQueryDto,
  ) {
    const clientId = req.user.clientId;

    const filters: FilterPhysicalInventoryDto = {
      id: query.id !== undefined ? Number(query.id) || undefined : undefined,
      id_user:
        query.id_user !== undefined ? Number(query.id_user) || undefined : undefined,
      id_bottle:
        query.id_bottle !== undefined ? Number(query.id_bottle) || undefined : undefined,
      date_from: query.date_from,
      date_to: query.date_to,
      search: typeof query.search === 'string' ? query.search.trim() : query.search,
      activatePaginated: query.activatePaginated,
    };

    // Remove undefined keys
    Object.keys(filters).forEach(
      (k) => (filters as any)[k] === undefined && delete (filters as any)[k],
    );

    const page = query.page ? Number(query.page) : 1;
    const limit = query.limit ? Number(query.limit) : 10;

    return this.physicalInventoryService.findAllPaginated(
      filters,
      clientId,
      page,
      limit,
    );
  }

  @Get(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  @ApiOperation({ summary: 'Get a physical inventory record by ID' })
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.physicalInventoryService.findOne(+id, req.user.clientId);
  }

  @Patch(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  @ApiOperation({ summary: 'Update a physical inventory record' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updatePhysicalInventoryDto: UpdatePhysicalInventoryDto,
    @Req() req: any,
  ) {
    return this.physicalInventoryService.update(
      +id,
      updatePhysicalInventoryDto,
      req.user.clientId,
    );
  }

  @Delete(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.DELETE,
  })
  @ApiOperation({ summary: 'Delete a physical inventory record' })
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.physicalInventoryService.remove(id, req.user.clientId);
  }
}
