import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBottleDto } from './dto/create-bottle.dto';
import { UpdateBottleDto } from './dto/update-bottle.dto';

@Injectable()
export class BottleService {
  private readonly logger = new Logger(BottleService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Crea una nueva botella en el catálogo maestro
   */
  async create(createBottleDto: CreateBottleDto) {
    try {
      const newBottle = await this.prisma.bottle.create({
        data: {
          name: createBottleDto.name,
          type: createBottleDto.type,
          brand: createBottleDto.brand,
          cost: createBottleDto.cost,
          photo: createBottleDto.photo,
          color: createBottleDto.color,
          category: createBottleDto.category,
          milliliters: createBottleDto.milliliters,
          height: createBottleDto.height,
          countryOfOrigin: createBottleDto.countryOfOrigin,
          manufacture: createBottleDto.manufacture,
          barcode: createBottleDto.barcode,
          QRCode: createBottleDto.QRCode,
          productionDate: createBottleDto.productionDate,
          container: createBottleDto.container,
          retailPrice: createBottleDto.retailPrice,
          id_super: createBottleDto.id_super,
        },
      });

      this.logger.log(`Botella global creada: ${newBottle.name}`);
      return newBottle;
    } catch (error) {
      this.logger.error(`Error al crear botella global: ${error.message}`);
      throw error;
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
      
      return {
        data: bottles,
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

  /**
   * Actualiza una botella en el catálogo maestro
   */
  async update(id: number, updateBottleDto: UpdateBottleDto) {
    try {
      // Verificar si la botella existe
      const existingBottle = await this.prisma.bottle.findUnique({
        where: { id },
      });
      
      if (!existingBottle) {
        return { message: `Botella con ID ${id} no encontrada`, status: 404 };
      }
      
      // Actualizar la botella
      const updatedBottle = await this.prisma.bottle.update({
        where: { id },
        data: {
          ...updateBottleDto,
        },
      });
      
      this.logger.log(`Botella global actualizada: ${updatedBottle.name}`);
      return updatedBottle;
    } catch (error) {
      this.logger.error(`Error al actualizar botella global: ${error.message}`);
      throw error;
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