import {
  Controller,
  Post,
  Body,
  HttpStatus,
  UseGuards,
  Req,
  NotFoundException,
  ConflictException,
  Patch,
  Param,
  ParseIntPipe,
  Get,
  Query,
  ValidationPipe,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { ClientService } from './client.service';
import { CreateClientDto } from './dto/create-client.dto';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { SuperAdminGuard } from 'src/auth/guard/super-admin.guard';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';
import { UpdateClientDto } from './dto/update-client.dto';
import { FilterClientDto, PaginatedClientQueryDto } from './dto/filter-client.dto';
import { FinderClientSuperService } from './service/finder-client-super.service';
import { DateValidationPipe } from 'src/common/pipe/date-validation/date-validation.pipe';
import { FileInterceptor } from '@nestjs/platform-express';
import { BooleanTransformPipe } from 'src/pipe/boolean-transform/boolean-transform.pipe';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';

const RESOURCE_KEY = 'client';
enum ACTIONS {
  CREATE = 'create',
  UPDATE = 'update',
  READ = 'read',
}

@ApiTags('clients')
@Controller('clients')
export class ClientController {
  constructor(
    private readonly clientService: ClientService,
    private readonly finderClientSuperService: FinderClientSuperService,
  ) { }

  @Get()
  @UseGuards(SuperAdminGuard)
  @ApiBearerAuth()
  async findAll() {
    const response = await this.clientService.findAll();
    if (response && 'status' in response) {
      if (response.status === 404) {
        throw new NotFoundException(response.message);
      }
      return {
        statusCode: response.status || HttpStatus.BAD_REQUEST,
        message: typeof response === 'object' && 'message' in response ? response.message : 'Error desconocido',
        data: null,
      };
    }
    return response;
  }

  @Get('paginated')
  @UseGuards(SuperAdminGuard)
  @ApiBearerAuth()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
    isSuper: true,
  })
  @ApiOperation({ summary: 'Obtener clientes paginados con filtros' })
  @ApiQuery({
    name: 'activatePaginated',
    required: false,
    type: Boolean,
    description:
      'Si es false, devuelve todos los registros sin paginación. Por defecto: true',
  })
  async findPaginated(
    @Query(new ValidationPipe({ transform: true, whitelist: true }))
    queryParams: PaginatedClientQueryDto,
    @Query('activatePaginated', new BooleanTransformPipe(true))
    activatePaginated: boolean,
  ) {
    const filters: FilterClientDto = {
      name: queryParams.name,
      email: queryParams.email,
      city: queryParams.city,
      status: queryParams.status,
      search: typeof queryParams.search === 'string' ? queryParams.search.trim() : queryParams.search,
      activatePaginated: queryParams.activatePaginated,
    };

    Object.keys(filters).forEach((k) => filters[k] === undefined && delete filters[k]);

    const page = queryParams.page ?? 1;
    const limit = queryParams.limit ?? 10;

    return this.finderClientSuperService.findClientsPaginated(page, limit, filters, activatePaginated);
  }

  @Get(':id')
  @UseGuards(SuperAdminGuard)
  @ApiBearerAuth()
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const response = await this.clientService.findOne(id);
    if (response && 'status' in response) {
      if (response.status === 404) {
        throw new NotFoundException(response.message);
      }
      return {
        statusCode: response.status || HttpStatus.BAD_REQUEST,
        message: typeof response === 'object' && 'message' in response ? response.message : 'Error desconocido',
        data: null,
      };
    }
    return response;
  }


  @Post()
  @UseGuards(SuperAdminGuard)
  @ApiBearerAuth()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.CREATE,
    isSuper: true,
  })
  @ApiOperation({ summary: 'Create a new client with its own database' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Client created successfully',
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Bad request' })
  @UseInterceptors(FileInterceptor('logo'))
  async create(
    @Body() createClientDto: CreateClientDto,
    @Req() req,
    @UploadedFile() logoFile?: Express.Multer.File
  ) {
    // Elimina campos vacíos
    Object.keys(createClientDto).forEach(key => {
      if (createClientDto[key] === '') {
        delete createClientDto[key];
      }
    });

    const superAdminId = req.user.sub;
    const result = await this.clientService.create(createClientDto, superAdminId, logoFile);
    if (result && 'status' in result) {
      if (result.status === 409) {
        throw new ConflictException(result.message);
      } else if (result.status === 404) {
        throw new NotFoundException(result.message);
      } else {
        throw new BadRequestException(result.message || 'Error desconocido');
      }
    }
    return result;
  }


  @Patch(':id')
  @UseGuards(SuperAdminGuard)
  @ApiBearerAuth()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
    isSuper: true,
  })
  @ApiOperation({ summary: 'Update client data' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Client updated successfully',
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Bad request' })
  @UseInterceptors(FileInterceptor('logo'))
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new DateValidationPipe()) updateClientDto: UpdateClientDto,
    @Req() req,
    @UploadedFile() logoFile?: Express.Multer.File,
  ) {
    // Si el DTO es undefined, inicialízalo como objeto vacío
    if (!updateClientDto) updateClientDto = {};

    // Elimina campos vacíos
    Object.keys(updateClientDto).forEach(key => {
      if (updateClientDto[key] === '') {
        delete updateClientDto[key];
      }
    });

    const response = await this.clientService.update(id, updateClientDto, logoFile);

    if (response && 'status' in response) {
      if (response.status === 409) {
        throw new ConflictException(response.message);
      } else if (response.status === 404) {
        throw new NotFoundException(response.message);
      } else {
        return {
          statusCode: response.status || HttpStatus.BAD_REQUEST,
          message: response.message || 'Error desconocido',
          data: null,
        };
      }
    }
    return response;
  }

  @Patch(':id/logo')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
    isSuper: true,
  })
  @ApiOperation({ summary: 'Update client logo image' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Client logo updated successfully',
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Client not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid file or bad request' })
  @UseInterceptors(FileInterceptor('logo'))
  async updateLogo(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() logoFile: Express.Multer.File,
  ) {
    if (!logoFile) {
      throw new BadRequestException('Logo file is required');
    }

    const response = await this.clientService.updateClientLogo(id, logoFile);

    if (response && 'status' in response) {
      if (response.status === 404) {
        throw new NotFoundException(response.message);
      } else {
        return {
          statusCode: response.status || HttpStatus.BAD_REQUEST,
          message: response.message || 'Error desconocido',
          data: null,
        };
      }
    }

    return {
      statusCode: HttpStatus.OK,
      message: 'Logo actualizado exitosamente',
      data: response,
    };
  }

}
