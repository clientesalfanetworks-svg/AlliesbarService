import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseBoolPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { StationService } from './station.service';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { CreateStationDto } from './dto/station.dto';
import { UpdateStationDTO } from './dto/update-station.dto';
import { UpdateSettingsBottleDto } from './dto/update-setting.dto';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';
import {
  FilterSettingsStationDto,
  FilterStationDto,
  PaginatedSettingsStationQueryDto,
  PaginatedStationQueryDto,
} from './dto/filter-stations.dto';
import { FinderStationService } from './service/FinderStation.service';
import { StationCreateService } from './service/station-create.service';
import { BooleanTransformPipe } from 'src/pipe/boolean-transform/boolean-transform.pipe';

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
  constructor(
    private readonly stationService: StationService,
    private readonly paginateService: FinderStationService,
    private readonly stationCreateService: StationCreateService,
  ) { }

  @Post()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.CREATE,
  })
  async createStation(@Body() createStationDto: CreateStationDto, @Req() req) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;
    const userId = req.user.userId;
    createStationDto.is_active = createStationDto.is_active ?? true;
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

  @Get('paginated')
  @ApiOperation({
    summary: 'Obtener estaciones con paginación y filtros opcionales',
  })
  @ApiQuery({
    name: 'activatePaginated',
    required: false,
    type: Boolean,
    description:
      'Si es false, devuelve todos los registros sin paginación. Por defecto: true',
  })
  @ApiQuery({
    name: 'isActive',
    required: false,
    type: Boolean,
  })
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  async findPaginated(
    @Req() req: any,
    @Query(new ValidationPipe({ transform: true, whitelist: true }))
    queryParams: PaginatedStationQueryDto,
    @Query('isActive', new BooleanTransformPipe(true))
    isActive: boolean
  ) {
    try {
      const clientId = req.user.clientId;
      // Construir el objeto de filtros
      const filters: FilterStationDto = {
        isActive: isActive,
        search: queryParams.search?.trim(),
        id_station: queryParams.id_station,
      };

      // Filtrar propiedades undefined
      Object.keys(filters).forEach(
        (key) => filters[key] === undefined && delete filters[key],
      );

      // Obtener los datos paginados (usar el valor de queryParams.activatePaginated)
      const activatePaginated = queryParams.activatePaginated ?? true;

      return await this.paginateService.findAllPaginated(
        clientId,
        queryParams.page || 1,
        queryParams.limit || 10,
        filters,
        activatePaginated,
      );
    } catch (error) {
      console.error('Error in paginated stations request:', error);
      throw new Error(
        `Error processing paginated stations request: ${error.message}`,
      );
    }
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
  @ApiOperation({
    summary: 'Obtener configuraciones de botellas por estación',
  })
  @ApiQuery({
    name: 'activatePaginated',
    required: false,
    type: Boolean,
    description:
      'Si es false, devuelve todos los registros sin paginación. Por defecto: true',
  })
  async findSettingsBottleByStation(
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
    @Query(new ValidationPipe({ transform: true, whitelist: true }))
    queryParams: PaginatedSettingsStationQueryDto,
  ) {
    const clientId = req.user.clientId;
    // Construir el objeto de filtros
    const filters: FilterSettingsStationDto = {
      search: queryParams.search?.trim(),
    };

    // Filtrar propiedades undefined
    Object.keys(filters).forEach(
      (key) => filters[key] === undefined && delete filters[key],
    );

    // Obtener los datos paginados (usar el valor de queryParams.activatePaginated)
    const activatePaginated = true; // debemos paginar siempre en este endpoint

    return await this.paginateService.findSettingsPaginated(
      clientId,
      id,
      queryParams.page || 1,
      queryParams.limit || 10,
      filters,
      activatePaginated,
    );
  }
  catch(error) {
    console.error('Error in paginated stations request:', error);
    throw new Error(
      `Error processing paginated stations request: ${error.message}`,
    );
  }

  @Get('create-status/:jobId')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  @ApiOperation({ summary: 'Consultar estado de creación de una estación' })
  @ApiResponse({ status: 200, description: 'Retorna el estado del trabajo de creación' })
  async getCreationStatus(@Param('jobId') jobId: string) {
    return await this.stationCreateService.getCreationStatus(jobId);
  }


  @Patch('settings/:id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  async updateSettingsBottle(
    @Body() data: UpdateSettingsBottleDto,
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const clientId = req.user.clientId;
    const response = await this.stationService.updateSettingsStation(
      id,
      clientId,
      data,
    );

    if (response['status'] === 404) {
      throw new NotFoundException(response['message']);
    }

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
    } else if (response['status'] === 400) {
      throw new BadRequestException(response['message']);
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
