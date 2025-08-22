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
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { FilterRoleDto, PaginatedRoleQueryDto } from './dto/filter-role.dto';
import { FinderRoleService } from './service/finder-roles.service';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';

const RESOURCE_KEY: string = 'role';
enum ACTIONS {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
}


@Controller('roles')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RolesController {
  constructor(private readonly rolesService: RolesService, private readonly finderService: FinderRoleService) { }

  @Post()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.CREATE,
  })
  async create(@Body() createRoleDto: CreateRoleDto, @Req() req) {
    const clientId = req.user.clientId;
    return this.rolesService.create(createRoleDto, clientId);
  }

  @Get()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  async findAll(@Req() req) {
    const clientId = req.user.clientId;

    return this.rolesService.findAll(clientId);
  }

  @Get("paginated")
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  async findPaginated(@Req() req, @Query(new ValidationPipe({ transform: true, whitelist: true }))
  queryParams: PaginatedRoleQueryDto,
    activatePaginated: boolean,) {
    const clientId = req.user.clientId;

    // Construir el objeto de filtros
    const filters: FilterRoleDto = {
      isActive: queryParams.isActive,
      scope: queryParams.scope,
      search: queryParams.search?.trim(),
    };

    // Filtrar propiedades undefined
    Object.keys(filters).forEach(
      (key) => filters[key] === undefined && delete filters[key],
    );


    // Obtener los datos paginados
    return await this.finderService.findAllPaginated(
      clientId,
      queryParams.page || 1,
      queryParams.limit || 10,
      filters,
      activatePaginated,
    );
  }

  @Get('by/:id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  async findOne(@Param('id', new ParseIntPipe()) id: string, @Req() req) {
    const clientId = req.user.clientId;
    return this.rolesService.findOne(+id, clientId);
  }

  @Get("permissions")
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  async findAllPermissions(@Req() req) {
    const clientId = req.user.clientId;

    return this.rolesService.findAllPermissions(clientId);
  }

  @Patch(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  async update(@Param('id', new ParseIntPipe()) id: string, @Body() updateRoleDto: UpdateRoleDto, @Req() req) {
    const { clientId, userId } = req.user;
    return this.rolesService.update(+id, updateRoleDto, clientId, userId);
  }

  @Delete(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.DELETE,
  })
  async remove(@Param('id') id: string) {
    return this.rolesService.remove(+id);
  }
}
