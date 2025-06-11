import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request, Query } from '@nestjs/common';
import { ClientBottleService } from './client-bottle.service';
import { CreateClientBottleDto } from './dto/create-client-bottle.dto';
import { UpdateClientBottleDto } from './dto/update-client-bottle.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { RolesGuard } from 'src/auth/guard/role.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { BottleSyncService } from './sync/bottle-sync.service';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('client-bottle')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ClientBottleController {
  constructor(
    private readonly clientBottleService: ClientBottleService,
    private readonly bottleSyncService: BottleSyncService
  ) { }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER') // Solo admin o manager pueden crear botellas
  async create(@Body() createClientBottleDto: CreateClientBottleDto, @Request() req) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;
    const userId = req.user.sub;

    // Crear botella usando el clientId del token
    return await this.clientBottleService.create(createClientBottleDto, clientId, userId);
  }

  @Get()
  async findAll(@Request() req, @Query() query) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;
    const { skip, take, filter } = query;

    return await this.clientBottleService.findAll(clientId, {
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined,
      filter: filter ? JSON.parse(filter) : {}
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;

    return await this.clientBottleService.findOne(+id, clientId);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER') // Solo admin o manager pueden actualizar
  async update(
    @Param('id') id: string,
    @Body() updateClientBottleDto: UpdateClientBottleDto,
    @Request() req
  ) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;

    return await this.clientBottleService.update(+id, updateClientBottleDto, clientId);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER') // Solo admin o manager pueden eliminar
  async remove(@Param('id') id: string, @Request() req) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;

    return await this.clientBottleService.remove(+id, clientId);
  }

  @Post('sync')
  async syncBottles(@Request() req, @Body() options: { onlyActive?: boolean; selectedIds?: number[] }) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;
    const userId = req.user.userId;
    console.log(userId)

    return await this.bottleSyncService.syncBottlesToClient(clientId, userId, options);
  }
}