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
import {
  ApiQuery,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { PhysicalInventoryService } from './physical-inventory.service';
import { CreatePhysicalInventoryDto } from './dto/create-physical-inventory.dto';
import { UpdatePhysicalInventoryDto } from './dto/update-physical-inventory.dto';
import { UpdateInventoryHeaderDto } from './dto/update-inventory-header.dto';
import { AddBottleToInventoryDto } from './dto/add-bottle-to-inventory.dto';
import { UpdateInventoryDetailDto } from './dto/update-inventory-detail.dto';
import {
  FilterPhysicalInventoryDto,
  PaginatedPhysicalInventoryQueryDto,
} from './dto/filter-physical-inventory.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';
import { BooleanTransformPipe } from 'src/pipe/boolean-transform/boolean-transform.pipe';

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
  @ApiOperation({
    summary: 'Create a new physical inventory with details',
    description:
      'Creates a physical inventory header with multiple detail lines (bottles). Only one inventory can be marked as baseline per client.',
  })
  @ApiResponse({
    status: 201,
    description: 'Physical inventory created successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation error' })
  @ApiResponse({
    status: 409,
    description: 'Conflict - baseline already exists',
  })
  create(
    @Body() createPhysicalInventoryDto: CreatePhysicalInventoryDto,
    @Req() req: any,
  ) {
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
  @ApiOperation({
    summary: 'Get all physical inventory records',
    description: 'Returns all physical inventory headers with their details',
  })
  findAll(@Req() req: any) {
    return this.physicalInventoryService.findAll(req.user.clientId);
  }

  @Get('paginated')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  @ApiOperation({
    summary: 'Get paginated physical inventory records',
    description:
      'Returns paginated list of physical inventory headers. Use filters to search by date, user, baseline status, or bottle.',
  })
  @ApiQuery({
    name: 'activatePaginated',
    required: false,
    type: Boolean,
    description:
      'Si es false, devuelve todos los registros sin paginación. Por defecto: true',
  })
  @ApiQuery({
    name: 'is_baseline',
    required: false,
    type: Boolean,
    description: 'Filter by baseline inventory',
  })
  @ApiQuery({
    name: 'id_bottle',
    required: false,
    type: Number,
    description: 'Filter by bottle ID (searches in details)',
  })
  @ApiResponse({ status: 200, description: 'Paginated list' })
  async findPaginated(
    @Req() req: any,
    @Query(new ValidationPipe({ transform: true, whitelist: true }))
    query: PaginatedPhysicalInventoryQueryDto,
    @Query('activatePaginated', new BooleanTransformPipe(true))
    activatePaginated: boolean,
  ) {
    const clientId = req.user.clientId;

    const filters: FilterPhysicalInventoryDto = {
      id: query.id !== undefined ? Number(query.id) || undefined : undefined,
      id_user:
        query.id_user !== undefined
          ? Number(query.id_user) || undefined
          : undefined,
      id_bottle:
        query.id_bottle !== undefined
          ? Number(query.id_bottle) || undefined
          : undefined,
      is_baseline: query.is_baseline,
      date_from: query.date_from,
      date_to: query.date_to,
      search:
        typeof query.search === 'string' ? query.search.trim() : query.search,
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
      activatePaginated,
    );
  }

  @Get(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  @ApiOperation({
    summary: 'Get a physical inventory record by ID',
    description: 'Returns a physical inventory header with all its details',
  })
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.physicalInventoryService.findOne(+id, req.user.clientId);
  }

  @Patch(':id/header')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  @ApiOperation({
    summary: '1. Update inventory header fields only',
    description:
      'Updates basic fields: name, date, time, is_baseline, id_station. Does not modify details.',
  })
  @ApiResponse({
    status: 200,
    description: 'Inventory header updated successfully',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflict - trying to set baseline when one already exists',
  })
  updateHeader(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateHeaderDto: UpdateInventoryHeaderDto,
    @Req() req: any,
  ) {
    return this.physicalInventoryService.updateHeader(
      +id,
      updateHeaderDto,
      req.user.clientId,
    );
  }

  @Post(':id/bottles')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  @ApiOperation({
    summary: '2. Add a new bottle to inventory',
    description:
      'Adds a new bottle to the inventory. Validates if the bottle already exists and returns an error with current quantity if it does.',
  })
  @ApiResponse({
    status: 201,
    description: 'Bottle added successfully',
  })
  @ApiResponse({
    status: 409,
    description: 'Bottle already exists in this inventory',
  })
  addBottle(
    @Param('id', ParseIntPipe) inventoryId: number,
    @Body() addBottleDto: AddBottleToInventoryDto,
    @Req() req: any,
  ) {
    return this.physicalInventoryService.addBottleToInventory(
      inventoryId,
      addBottleDto,
      req.user.clientId,
    );
  }

  @Patch('details/:detailId')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  @ApiOperation({
    summary: '3. Update inventory detail (quantity or cost)',
    description:
      'Updates quantity and/or unit cost of a specific bottle in the inventory. Automatically recalculates total_cost.',
  })
  @ApiResponse({
    status: 200,
    description: 'Inventory detail updated successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Inventory detail not found',
  })
  updateDetail(
    @Param('detailId', ParseIntPipe) detailId: number,
    @Body() updateDetailDto: UpdateInventoryDetailDto,
    @Req() req: any,
  ) {
    return this.physicalInventoryService.updateInventoryDetail(
      detailId,
      updateDetailDto,
      req.user.clientId,
    );
  }

  @Delete('details/:detailId')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  @ApiOperation({
    summary: '4. Remove a bottle from inventory',
    description:
      'Deletes a specific bottle/detail from the inventory.',
  })
  @ApiResponse({
    status: 200,
    description: 'Bottle removed successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Inventory detail not found',
  })
  removeBottle(
    @Param('detailId', ParseIntPipe) detailId: number,
    @Req() req: any,
  ) {
    return this.physicalInventoryService.removeBottleFromInventory(
      detailId,
      req.user.clientId,
    );
  }

  @Patch(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  @ApiOperation({
    summary: '[DEPRECATED] Update a physical inventory record',
    description:
      '[DEPRECATED] Use specific endpoints: PATCH /:id/header, POST /:id/bottles, PATCH /details/:detailId, DELETE /details/:detailId',
  })
  @ApiResponse({
    status: 200,
    description: 'Physical inventory updated successfully',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflict - trying to set baseline when one already exists',
  })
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
  @ApiOperation({
    summary: 'Delete a physical inventory record',
    description:
      'Deletes the physical inventory header and all its details (cascade)',
  })
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.physicalInventoryService.remove(id, req.user.clientId);
  }
}
