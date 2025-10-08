import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBottleDto } from './dto/create-bottle.dto';
import { UpdateBottleDto } from './dto/update-bottle.dto';
import { NotificationService } from 'src/notification/notification.service';
import { StatusNotification } from '@prisma/client';
import { QrcodeService } from 'src/common/service/qrcode.service';
import { ExceptionService } from 'src/common/service/exception.service';
import { ImagesService } from 'src/images/images.service';

@Injectable()
export class BottleService {
  private readonly logger = new Logger(BottleService.name);

  constructor(private prisma: PrismaService,
    private notificationService: NotificationService,
    private qrcodeService: QrcodeService,
    private exepcionService: ExceptionService,
    private imagesService: ImagesService
  ) { }

  /**
   * Crea una nueva botella en el catálogo maestro
   */
  async create(createBottleDto: CreateBottleDto, photo?: Express.Multer.File) {
    try {
      const newBottle = await this.prisma.bottle.create({
        data: {
          name: createBottleDto.name,
          type: createBottleDto.type,
          brand: createBottleDto.brand,
          cost: createBottleDto.cost,
          photo: "", // temporal empty url photo path
          color: createBottleDto.color as any, // Type assertion to handle enum mismatch
          category: createBottleDto.category,
          milliliters: createBottleDto.milliliters,
          height: createBottleDto.height,
          countryOfOrigin: createBottleDto.countryOfOrigin,
          manufacture: createBottleDto.manufacture,
          barcode: createBottleDto.barcode,
          QRCode: "", // empty initially, will be updated later
          productionDate: createBottleDto.productionDate || new Date(),
          container: createBottleDto.container,
          retailPrice: createBottleDto.retailPrice,
          id_super: createBottleDto.id_super,
        },
      });



      const newUpdate = await this.prisma.bottle.update({
        where: { id: newBottle.id },
        data: { QRCode: `${newBottle.id}` }
      })

      // Handle photo upload if provided
      if (photo) {
        const imageUploadResult = await this.imagesService.handleUpload(photo, newBottle.id, "bottles");
        // Update the bottle with the uploaded image URL
        await this.prisma.bottle.update({
          where: { id: newBottle.id },
          data: { photo: imageUploadResult.url }
        });
        newUpdate.photo = imageUploadResult.url; // Update local reference
      }


      await this.createBottleNotification(newBottle);
      this.logger.log(`Botella global creada: ${newBottle.name}`);
      return newUpdate;
    } catch (error) {
      // Log and throw other errors
      this.logger.error(`Error al crear botella global: ${error.message}`);
      return this.exepcionService.handleException(error, 'create', 'bottle')
    }
  }

  /**
 * Creates a notification for a newly added bottle
 */
  private async createBottleNotification(bottle: any, isUpdate = false) {
    try {
      const notificationMessage = isUpdate ?
        `Botella actualizada en el catálogo: ${bottle.name} (${bottle.brand})` :
        `Nueva botella añadida al catálogo: ${bottle.name} (${bottle.brand})`;
      await this.notificationService.create({
        message: notificationMessage,
        status: StatusNotification.UNREAD,
        id_super: bottle.id_super
      });

      this.logger.log(`Notificación creada para la botella: ${bottle.name}`);
    } catch (error) {
      this.logger.error(`Error al crear notificación para la botella: ${error.message}`);
      // We don't throw here to prevent bottle creation from failing if notification fails
    }
  }

  /**
   * Obtiene todas las botellas del catálogo maestro
   */
  async findAll(options?: { skip?: number; take?: number; filter?: any }) {
    try {
      const { skip = 0, take = 100, filter = {} } = options || {};

      const bottles = await this.prisma.bottle.findMany({
        skip,
        take,
        where: filter,
        orderBy: { name: 'asc' },
      });

      const totalCount = await this.prisma.bottle.count({ where: filter });

      // Generate QR code URLs for all bottles
      const bottlesWithQR = await Promise.all(bottles.map(async (bottle) => {
        const qrCodeUrl = await this.qrcodeService.generateQRAsDataURL(`allies-bar://bottles/${bottle.id}`);
        return {
          ...bottle,
          qrCodeUrl // Add the QR code URL to the bottle data
        };
      }));
      return {
        data: bottlesWithQR,
        meta: {
          total: totalCount,
          skip,
          take,
        }
      };
    } catch (error) {
      this.logger.error(`Error al obtener botellas globales: ${error.message}`);
      throw error;
    }
  }

  /**
   * Obtiene una botella específica del catálogo maestro por su ID
   */
  async findOne(id: number) {
    try {
      const bottle = await this.prisma.bottle.findUnique({
        where: { id },
      });

      if (!bottle) {
        return { message: `Botella con ID ${id} no encontrada`, status: 404 };
      }

      return bottle;
    } catch (error) {
      this.logger.error(`Error al obtener botella global: ${error.message}`);
      throw error;
    }
  }

  async findByBarcode(barcode: string) {
    try {
      const response = await this.prisma.bottle.findUnique({
        where: { barcode },
      });
      if (!response) {
        return { message: `Botella con código de barras ${barcode} no encontrada`, status: 404 };
      }
      return response;
    } catch (error) {
      this.logger.error(`Error al obtener botella por código de barras: ${error.message}`);
      throw error;
    }
  }
  /**
   * Actualiza una botella en el catálogo maestro
   */
  async update(id: number, updateBottleDto: UpdateBottleDto, photo?: Express.Multer.File) {
    try {
      const existingBottle = await this.prisma.bottle.findUnique({ where: { id } });
      if (!existingBottle) {
        return { message: `Botella con ID ${id} no encontrada`, status: 404 };
      }

      // Si viene foto, elimina la anterior y sube la nueva
      if (photo) {
        if (existingBottle.photo) {
          const nombreArchivo = existingBottle.photo.split('/').pop();
          if (nombreArchivo) {
            await this.imagesService.deleteImage(nombreArchivo, 'bottles');
          }
        }
        const imageUploadResult = await this.imagesService.handleUpload(photo, id, "bottles");
        updateBottleDto.photo = imageUploadResult.url;
      }

      const updatedBottle = await this.prisma.bottle.update({
        where: { id },
        data: { ...updateBottleDto },
      });

      await this.createBottleNotification(updatedBottle, true);
      return updatedBottle;
    } catch (error) {
      this.logger.error(`Error al actualizar botella global: ${error.message}`);
      return this.exepcionService.handleException(error, 'update', 'bottle');
    }
  }

  /**
   * Elimina una botella del catálogo maestro
   */
  async remove(id: number) {
    try {
      // Verificar si la botella existe
      const existingBottle = await this.prisma.bottle.findUnique({
        where: { id },
      });

      if (!existingBottle) {
        return { message: `Botella con ID ${id} no encontrada`, status: 404 };
      }

      // Eliminar la botella
      await this.prisma.bottle.delete({
        where: { id },
      });

      this.logger.log(`Botella global eliminada: ID ${id}`);
      return { message: `Botella con ID ${id} eliminada correctamente`, status: 200 };
    } catch (error) {
      this.logger.error(`Error al eliminar botella global: ${error.message}`);
      throw error;
    }
  }
}