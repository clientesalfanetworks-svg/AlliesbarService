import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { StationService } from './station.service';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CreateStationDto } from './dto/station.dto';
import { UpdateStationDTO } from './dto/update-station.dto';
import { UpdateSettingsBottleDto } from './dto/update-setting.dto';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';

const RESOURCE_KEY = 'station';
enum ACTIONS {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
}

@Controller('station')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class StationController {
  constructor(private readonly stationService: StationService) {}

  @Post()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.CREATE,
  })
  async createStation(@Body() createStationDto: CreateStationDto, @Req() req) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;
    const userId = req.user.userId;
    return this.stationService.createStation(
      createStationDto,
      clientId,
      userId,
    );
  }

  @Get()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  async findAllStations(@Req() req) {
    const clientId = req.user.clientId;
    const response = await this.stationService.findAllStations(clientId);
    if (response['status'] === 404) {
      throw new NotFoundException(response['message']);
    }
    return response;
  }

  @Get(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  async findOneStation(@Req() req, @Param('id', ParseIntPipe) id: number) {
    const clientId = req.user.clientId;
    const response = await this.stationService.findOneStation(id, clientId);
    if (response['status'] === 404) {
      throw new NotFoundException(response['message']);
    }
    return response;
  }

  @Get('settings/:id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  async findSettingsBottleByStation(
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const clientId = req.user.clientId;
    const response = await this.stationService.findSettingsBottle(id, clientId);
    return response;
  }

  @Patch('settings/:id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  async updateSettingsBottle(
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateSettingsBottleDto,
  ) {
    const clientId = req.user.clientId;
    const response = await this.stationService.updateSettingsStation(
      id,
      clientId,
      data,
    );
    return response;
  }

  @Patch(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  async updateStation(
    @Body() updateStationDto: UpdateStationDTO,
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const clientId = req.user.clientId;
    const userId = req.user.userId;
    const response = await this.stationService.updateStation(
      id,
      updateStationDto,
      clientId,
      userId,
    );
    if (response['status'] === 404) {
      throw new NotFoundException(response['message']);
    }
    return response;
  }

  @Delete(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.DELETE,
  })
  async deleteStation(@Req() req, @Param('id', ParseIntPipe) id: number) {
    const clientId = req.user.clientId;
    const response = await this.stationService.deleteStation(id, clientId);
    if (response['status'] === 404) {
      throw new NotFoundException(response['message']);
    }
    return response;
  }
}
