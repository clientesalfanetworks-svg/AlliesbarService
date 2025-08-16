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
  ConflictException,
  UsePipes,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  UseInterceptors,
  BadRequestException,
  Res,
} from '@nestjs/common';
import { BottleService } from './bottle.service';
import { CreateBottleDto } from './dto/create-bottle.dto';
import { UpdateBottleDto } from './dto/update-bottle.dto';
import { SuperAdminGuard } from 'src/auth/guard/super-admin.guard';
import { ApiBearerAuth, ApiBody, ApiConsumes } from '@nestjs/swagger';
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

@Controller('bottle')
@UseGuards(SuperAdminGuard)
@ApiBearerAuth()
export class BottleController {
  constructor(
    private readonly bottleService: BottleService,
    private readonly imagesService: ImagesService,
  ) {}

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
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
    isSuper: true,
  })
  @UsePipes(new DateValidationPipe())
  async update(
    @Param('id') id: string,
    @Body() updateBottleDto: UpdateBottleDto,
  ) {
    const response = await this.bottleService.update(+id, updateBottleDto);

    if (response['status'] === 409) {
      throw new ConflictException(response['message']); // Return conflict error if it exists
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
}
