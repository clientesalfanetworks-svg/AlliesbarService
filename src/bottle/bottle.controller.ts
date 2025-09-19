import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, ConflictException, UsePipes, UploadedFile, ParseFilePipe, MaxFileSizeValidator, FileTypeValidator, UseInterceptors, BadRequestException, Res, Query, ValidationPipe } from '@nestjs/common';
import { BottleService } from './bottle.service';
import { CreateBottleDto } from './dto/create-bottle.dto';
import { UpdateBottleDto } from './dto/update-bottle.dto';
import { SuperAdminGuard } from 'src/auth/guard/super-admin.guard';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { DateValidationPipe } from 'src/common/pipe/date-validation/date-validation.pipe';
import { FileInterceptor } from '@nestjs/platform-express';
import { createBottleSchema } from './contants';
import { plainToClass } from 'class-transformer';
import { validate } from 'class-validator';
import { ImagesService } from 'src/images/images.service';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';

const RESOURCE_KEY = 'bottle';
enum ACTIONS {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
}
import { BottleImportService } from './service/import.service';
import { BottleFinderService } from './service/finder.service';
import { FilterBottleDto, PaginatedBottleQueryDto } from './dto/filter-bottle.dto';
import { BooleanTransformPipe } from 'src/pipe/boolean-transform/boolean-transform.pipe';

@Controller('bottle')
@UseGuards(SuperAdminGuard)
@ApiBearerAuth()
@ApiTags('Bottles')
export class BottleController {
  constructor(

    private readonly bottleService: BottleService,
    private readonly imagesService: ImagesService,
    private readonly bottleImportService: BottleImportService,
    private readonly bottleFinderService: BottleFinderService
  ) { }

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('photo', {
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
      },
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
          return cb(
            new BadRequestException(
              'Solo se permiten imágenes (jpg, jpeg, png, webp)',
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.CREATE,
    isSuper: true,
  })
  @ApiBody(createBottleSchema)
  async create(@UploadedFile() photo: Express.Multer.File, @Req() req) {
    try {
      // Validar que la foto esté presente
      if (!photo) {
        throw new BadRequestException('La foto es requerida');
      }

      // Extraer datos del form-data y transformar tipos
      const formData = this.transformFormData(req.body);

      // Crear instancia del DTO desde form-data
      const createBottleDto = plainToClass(CreateBottleDto, {
        ...formData,
        id_super: req.user.sub,
      });

      // Validar usando class-validator
      const validationErrors = await validate(createBottleDto);

      if (validationErrors.length > 0) {
        const errorMessages = validationErrors
          .map((error) => Object.values(error.constraints || {}).join(', '))
          .join('; ');

        throw new BadRequestException(
          `Errores de validación: ${errorMessages}`,
        );
      }

      const response = await this.bottleService.create(createBottleDto, photo);

      if (response['status'] === 409) {
        throw new ConflictException(response['message']);
      }

      return response;
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }
      throw new BadRequestException(
        `Error al procesar la solicitud: ${error.message}`,
      );
    }
  }
  /**
   * Método auxiliar para transformar datos de form-data a tipos correctos
   */
  private transformFormData(formData: any): Partial<CreateBottleDto> {
    const transformed: any = {};

    // Campos string (no necesitan transformación)
    const stringFields = [
      'name',
      'type',
      'category',
      'brand',
      'color',
      'countryOfOrigin',
      'manufacture',
      'container',
      'barcode',
    ];
    stringFields.forEach((field) => {
      if (formData[field]) {
        transformed[field] = formData[field];
      }
    });

    // Campos numéricos (necesitan parseInt)
    const numberFields = ['milliliters', 'height', 'cost', 'retailPrice'];
    numberFields.forEach((field) => {
      if (formData[field]) {
        const parsed = parseInt(formData[field]);
        if (isNaN(parsed)) {
          throw new BadRequestException(`${field} debe ser un número válido`);
        }
        transformed[field] = parsed;
      }
    });

    return transformed;
  }

  @Get()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
    isSuper: true,
  })
  findAll() {
    return this.bottleService.findAll();
  }


  @Get('paginated')
  @ApiOperation({ summary: 'Get paginated bottles with filters' })
  @ApiQuery({
    name: 'activatePaginated',
    required: false,
    type: Boolean,
    description:
      'Si es false, devuelve todos los registros sin paginación. Por defecto: true',
  })
  async findPaginated(
    @Query(new ValidationPipe({ transform: true, whitelist: true }))
    queryParams: PaginatedBottleQueryDto,
    @Query('activatePaginated', new BooleanTransformPipe(true))
    activatePaginated: boolean,
  ) {
    const filters: FilterBottleDto = {
      id: queryParams.id,
      id_super: queryParams.id_super,
      brand: queryParams.brand,
      type: queryParams.type,
      category: queryParams.category,
      color: queryParams.color,
      search: typeof queryParams.search === 'string' ? queryParams.search.trim() : queryParams.search,
    };

    // Remove undefined keys
    Object.keys(filters).forEach((k) => filters[k] === undefined && delete filters[k]);

    const page = queryParams.page ?? 1;
    const limit = queryParams.limit ?? 10;

    console.log(activatePaginated,"jajaj")

    return this.bottleFinderService.findBottlesPaginated(page, limit, filters, activatePaginated);
  }

  @Get(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
    isSuper: true,
  })
  findOne(@Param('id') id: string) {
    return this.bottleService.findOne(+id);
  }

  @Patch(':id')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('photo', {
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (!file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
        return cb(new BadRequestException('Solo se permiten imágenes (jpg, jpeg, png, webp)'), false);
      }
      cb(null, true);
    },
  }))
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
    isSuper: true,
  })
  @ApiBody(createBottleSchema) // Puedes usar el mismo schema que en create
  @UsePipes(new DateValidationPipe())
  async update(
    @Param('id') id: string,
    @UploadedFile() photo: Express.Multer.File,
    @Req() req,
  ) {
    // Transformar datos del form-data
    const formData = this.transformFormData(req.body);

    // Crear instancia del DTO desde form-data
    const updateBottleDto = plainToClass(UpdateBottleDto, formData);

    // Validar usando class-validator
    const validationErrors = await validate(updateBottleDto);
    if (validationErrors.length > 0) {
      const errorMessages = validationErrors
        .map((error) => Object.values(error.constraints || {}).join(', '))
        .join('; ');
      throw new BadRequestException(`Errores de validación: ${errorMessages}`);
    }

    // Elimina campos vacíos
    Object.keys(updateBottleDto).forEach(key => {
      if (updateBottleDto[key] === '') {
        delete updateBottleDto[key];
      }
    });

    const response = await this.bottleService.update(+id, updateBottleDto, photo);

    if (response['status'] === 409) {
      throw new ConflictException(response['message']);
    }

    return response;
  }

  @Delete(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.DELETE,
    isSuper: true,
  })
  remove(@Param('id') id: string) {
    return this.bottleService.remove(+id);
  }

  @Post('import-csv')
  @ApiOperation({ summary: 'Importar botellas desde archivo CSV (procesamiento asíncrono)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Archivo CSV con información de botellas',
        },
      },
      required: ['file']
    },
  })
  @ApiResponse({
    status: 202,
    description: 'Importación iniciada en segundo plano',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        jobId: { type: 'string' },
        status: { type: 'string' }
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Error en formato o contenido del archivo' })
  @UseInterceptors(FileInterceptor('file', {
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB max
    },
    fileFilter: (req, file, cb) => {
      // Validar que sea un archivo CSV
      if (!file.originalname.match(/\.(csv)$/)) {
        return cb(new BadRequestException('Solo se permiten archivos CSV'), false);
      }
      cb(null, true);
    },
  }))
  async importCsv(
    @UploadedFile() file: Express.Multer.File,
    @Req() req
  ) {
    if (!file) {
      throw new BadRequestException('No se ha proporcionado ningún archivo CSV');
    }

    try {
      const superAdminId = req.user.sub; // ID del super admin desde JWT
      return await this.bottleImportService.queueImportFromCsv(file, superAdminId);
    } catch (error) {
      throw new BadRequestException({
        success: false,
        message: `Error al iniciar la importación: ${error.message}`,
        error: error.message
      });
    }
  }

  @Get('import-status/:jobId')
  @ApiOperation({ summary: 'Consultar estado de una importación CSV' })
  async getImportStatus(@Param('jobId') jobId: string) {
    return await this.bottleImportService.getImportStatus(jobId);
  }
}
