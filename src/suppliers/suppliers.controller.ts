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
  NotFoundException,
  ConflictException,
  ParseIntPipe,
  Query,
  ValidationPipe,
} from '@nestjs/common';
import { SuppliersService } from './suppliers.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';
import { PaginatedSupplierQueryDto, FilterSupplierDto } from './dto/filter-supplier.dto';

const RESOURCE_KEY = 'supplier';
enum ACTIONS {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
}

@ApiTags('suppliers')
@Controller('suppliers')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Post()
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.CREATE })
  @ApiOperation({ summary: 'Create a new supplier' })
  @ApiResponse({ status: 201, description: 'Supplier created' })
  async create(@Body() createSupplierDto: CreateSupplierDto, @Req() req) {
    const userId = req.user.userId ?? req.user.sub;
    createSupplierDto.id_user = parseInt(String(userId));
    const response = await this.suppliersService.create(createSupplierDto, req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }

  @Get()
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  @ApiOperation({ summary: 'Get all suppliers' })
  @ApiResponse({ status: 200, description: 'List of suppliers' })
  async findAll(@Req() req) {
    const response = await this.suppliersService.findAll(req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }

  @Get('paginated')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  @ApiOperation({ summary: 'Get paginated suppliers' })
  @ApiQuery({
    name: 'activatePaginated',
    required: false,
    type: Boolean,
    description: 'If false returns all records without pagination (default true)',
  })
  @ApiResponse({ status: 200, description: 'Paginated list' })
  async findPaginated(
    @Req() req,
    @Query(new ValidationPipe({ transform: true, whitelist: true })) query: PaginatedSupplierQueryDto,
  ) {
    const clientId = req.user.clientId;

    const filters: FilterSupplierDto = {
      id: query.id,
      name: query.name,
      person_contact: query.person_contact,
      city: query.city,
      country: query.country,
      search: typeof query.search === 'string' ? query.search.trim() : query.search,
      activatePaginated: query.activatePaginated,
    };

    Object.keys(filters).forEach((k) => (filters as any)[k] === undefined && delete (filters as any)[k]);

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    return this.suppliersService.findAllPaginated(filters, clientId, page, limit);
  }

  @Get(':id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  @ApiOperation({ summary: 'Get a supplier by ID' })
  @ApiResponse({ status: 200, description: 'Supplier found' })
  @ApiResponse({ status: 404, description: 'Supplier not found' })
  async findOne(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const response = await this.suppliersService.findOne(id, req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }

  @Patch(':id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.UPDATE })
  @ApiOperation({ summary: 'Update a supplier by ID' })
  @ApiResponse({ status: 200, description: 'Supplier updated' })
  @ApiResponse({ status: 404, description: 'Supplier not found' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateSupplierDto: UpdateSupplierDto,
    @Req() req,
  ) {
    const userId = req.user.userId ?? req.user.sub;
    if (userId) (updateSupplierDto as any).id_user = parseInt(String(userId));

    const response = await this.suppliersService.update(id, updateSupplierDto, req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }

  @Delete(':id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.DELETE })
  @ApiOperation({ summary: 'Delete a supplier by ID' })
  @ApiResponse({ status: 200, description: 'Supplier deleted' })
  @ApiResponse({ status: 404, description: 'Supplier not found' })
  async remove(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const response = await this.suppliersService.remove(id, req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }
}
