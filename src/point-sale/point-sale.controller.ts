import { Controller, Get, Post, Body, Patch, Param, Delete, Req, UseGuards, ParseIntPipe, Query, ValidationPipe } from '@nestjs/common';
import { PointSaleServiceCreateAndUpdate } from './service/point-sale.service';
import { CreatePointSaleDto } from './dto/create-point-sale.dto';
import { UpdatePointSaleDto } from './dto/update-point-sale.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { FinderPointService } from './service/finder-point.service';
import { RemovePointService } from './service/remove-point.service';
import { FilterPointSaleDto, PaginatedPointSaleQueryDto } from './dto/filter-point-sale-dto';
import { BooleanTransformPipe } from 'src/pipe/boolean-transform/boolean-transform.pipe';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';

const RESOURCE_KEY = 'point-sale';
enum ACTIONS {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
}

@Controller('point-sale')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PointSaleController {
  constructor(
    private readonly pointSaleService: PointSaleServiceCreateAndUpdate,
    private readonly finderPointService: FinderPointService,
    private readonly removePointService: RemovePointService,
  ) { }

  @Post()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.CREATE,
  })
  create(@Body() createPointSaleDto: CreatePointSaleDto, @Req() req: any) {
    return this.pointSaleService.create(createPointSaleDto, req.user.clientId, req.user.userId);
  }

  @Get('paginated')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  @ApiOperation({ summary: 'Paginated point sales' })
  @ApiResponse({ status: 200, description: 'Paginated list' })
  @ApiQuery({
    name: 'taxPresent',
    type: Boolean,
    required: false,
    description: 'Filter by presence of tax: true => tax > 0, false => tax null or 0',
  })
  async findPaginated(
    @Req() req: any,
    @Query('taxPresent', new BooleanTransformPipe(false))
    taxPresent: boolean,
    @Query(new ValidationPipe({ transform: true, whitelist: true })) query: PaginatedPointSaleQueryDto,
  ) {
    const clientId = req.user.clientId;
    const page = Number(query.page ?? 1);
    const limit = Number(query.limit ?? 10);

    // Build filters object from query and remove pagination keys
    const filters: FilterPointSaleDto = { ...query };

    // only set taxPresent if the param was actually provided in the request query
    if (Object.prototype.hasOwnProperty.call(req.query || {}, 'taxPresent')) {
      filters.taxPresent = taxPresent;
    } else {
      // ensure it's not present when client didn't send it
      delete (filters as any).taxPresent;
    }

    delete (filters as any).page;
    delete (filters as any).limit;

    // remove undefined keys
    Object.keys(filters).forEach((k) => (filters as any)[k] === undefined && delete (filters as any)[k]);

    return this.finderPointService.findAllPaginated(clientId, page, limit, filters);
  }

  @Get(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any
  ) {
    return this.finderPointService.findOne(id, req.user.clientId);
  }

  @Patch(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updatePointSaleDto: UpdatePointSaleDto,
    @Req() req: any
  ) {
    return this.pointSaleService.update(id, updatePointSaleDto, req.user.clientId, req.user.userId);
  }

  @Delete(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.DELETE,
  })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any
  ) {
    return this.removePointService.remove(id, req.user.clientId);
  }
}
