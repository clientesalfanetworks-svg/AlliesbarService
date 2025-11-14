import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, ParseIntPipe, Query, ValidationPipe } from '@nestjs/common';
import { ApiQuery, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SuppliesService } from './supplies.service';
import { CreateSupplyDto } from './dto/create-supply.dto';
import { UpdateSupplyDto } from './dto/update-supply.dto';
import { FilterSupplyDto, PaginatedSupplyQueryDto } from './dto/filter-supply.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';
const RESOURCE_KEY = 'supplies';
enum ACTIONS {
  CREATE = 'create',
  UPDATE = 'update',
  READ = 'read',
  DELETE = 'delete',
}

@ApiTags('supplies')
@Controller('supplies')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SuppliesController {
  constructor(private readonly suppliesService: SuppliesService) { }

  @Post()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.CREATE,
  })
  create(@Body() createSupplyDto: CreateSupplyDto, @Req() req: any) {
    const userId = req.user.userId;
    createSupplyDto.id_user = userId;
    return this.suppliesService.create(createSupplyDto, req.user.clientId);
  }

  @Get()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  findAll(@Req() req: any) {
    return this.suppliesService.findAll(req.user.clientId);
  }

  @Get('paginated')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  @ApiOperation({ summary: 'Get paginated supplies' })
  @ApiQuery({
    name: 'activatePaginated',
    required: false,
    type: Boolean,
    description: 'If false returns all records without pagination (default true)',
  })
  @ApiResponse({ status: 200, description: 'Paginated list' })
  async findPaginated(
    @Req() req: any,
    @Query(new ValidationPipe({ transform: true, whitelist: true })) query: PaginatedSupplyQueryDto,
  ) {
    const clientId = req.user.clientId;

    const filters: FilterSupplyDto = {
      id: query.id !== undefined ? (Number(query.id) || undefined) : undefined,
      id_user: query.id_user !== undefined ? (Number(query.id_user) || undefined) : undefined,
      name: query.name,
      type: query.type,
      expiration_date_from: query.expiration_date_from,
      expiration_date_to: query.expiration_date_to,
      search: typeof query.search === 'string' ? query.search.trim() : query.search,
    };

    // remove undefined keys
    Object.keys(filters).forEach((k) => (filters as any)[k] === undefined && delete (filters as any)[k]);

    const page = query.page ? Number(query.page) : 1;
    const limit = query.limit ? Number(query.limit) : 10;

    return this.suppliesService.findAllPaginated(filters, clientId, page, limit);
  }

  @Get(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.suppliesService.findOne(+id, req.user.clientId);
  }

  @Patch(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  update(@Param('id', ParseIntPipe) id: number, @Body() updateSupplyDto: UpdateSupplyDto, @Req() req: any) {
    return this.suppliesService.update(+id, updateSupplyDto, req.user.clientId);
  }

  @Delete(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.DELETE,
  })
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.suppliesService.remove(id, req.user.clientId);
  }
}
