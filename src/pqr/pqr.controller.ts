import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, Query } from '@nestjs/common';
import { PqrService } from './pqr.service';
import { CreatePqrDto } from './dto/create-pqr.dto';
import { UpdatePqrDto } from './dto/update-pqr.dto';
import { SuperAdminGuard } from 'src/auth/guard/super-admin.guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { RolesGuard } from 'src/auth/guard/role.guard';
import { PaginatedPqrQueryDto } from './dto/filter-pqr.dto';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';


const RESOURCE_KEY: string = 'Registration request';
enum ACTIONS {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
}

@Controller('pqr')
export class PqrController {
  constructor(private readonly pqrService: PqrService) { }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @UseGuards(SuperAdminGuard)
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.CREATE,
  })
  @ApiBearerAuth()
  async create(@Body() createPqrDto: CreatePqrDto, @Req() req: any) {
    createPqrDto.id_client = req.user.clientId;
    createPqrDto.id_user_client = req.user.userId;
    const response = await this.pqrService.create(createPqrDto);
    return response;
  }

  @Get()
  @UseGuards(SuperAdminGuard)
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
    isSuper: true,
  })
  @ApiBearerAuth()
  findAll() {
    return this.pqrService.findAll();
  }

  @Get('paginate')
  @UseGuards(SuperAdminGuard)
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
    isSuper: true,
  })
  @ApiBearerAuth()
  async paginate(@Query() query: PaginatedPqrQueryDto) {
    return this.pqrService.paginate(query);
  }


  @Get(':id')
  @UseGuards(SuperAdminGuard)
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
    isSuper: true,
  })
  @ApiBearerAuth()
  findOne(@Param('id') id: string) {
    return this.pqrService.findOne(+id);
  }

  @Patch(':id')
  @UseGuards(SuperAdminGuard)
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
    isSuper: true,
  })
  @ApiBearerAuth()
  update(@Param('id') id: string, @Body() updatePqrDto: UpdatePqrDto) {
    return this.pqrService.update(+id, updatePqrDto);
  }

  @Delete(':id')
  @UseGuards(SuperAdminGuard)
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.DELETE,
    isSuper: true,
  })
  @ApiBearerAuth()
  remove(@Param('id') id: string) {
    return this.pqrService.remove(+id);
  }
}
