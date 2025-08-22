
import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request, Query, BadRequestException, NotFoundException } from '@nestjs/common';
import { ClientBottleService } from './client-bottle.service';
import { CreateClientBottleDto } from './dto/create-client-bottle.dto';
import { UpdateClientBottleDto } from './dto/update-client-bottle.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { RolesGuard } from 'src/auth/guard/role.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { BottleSyncService } from './sync/bottle-sync.service';
import { ApiBearerAuth } from '@nestjs/swagger';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';

const RESOURCE_KEY = 'bottle';
enum ACTIONS {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  SYNC = 'synchronize',
}
import { FinderClientBottleService } from './service/finder.service';
import { LookupUpcDto } from './dto/lookup-upc.dto';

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

  @Get(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  async findOne(@Param('id') id: string, @Request() req) {
    console.log("Entra aqui++++++", id)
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
  @Roles('ADMIN', 'MANAGER') // Solo admin o manager pueden actualizar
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
}
