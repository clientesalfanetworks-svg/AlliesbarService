import { Injectable, Logger } from '@nestjs/common';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { CreateClientBottleDto } from './dto/create-client-bottle.dto';
import { UpdateClientBottleDto } from './dto/update-client-bottle.dto';
import { BottleLabelService } from 'src/bottle-label/bottle-label.service';
import { randomInt } from 'crypto';
import { CounterService } from 'src/counter/counter.service';
import { CreateCounterDto } from 'src/counter/dto/create-counter.dto';

@Injectable()
export class ClientBottleService {
  private readonly logger = new Logger(ClientBottleService.name);

  constructor(
    private tenantPrisma: TenantPrismaService,
    private bottleLabelService: BottleLabelService,
    private readonly counterService: CounterService
  ) { }

  /**
   * Crea una nueva botella en la base de datos del cliente
   */
  async create(createClientBottleDto: CreateClientBottleDto, clientId: number, userId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      // Crear la botella específica para el cliente
      const newBottle = await tenantDb.bottleClient.create({
        data: {
          name: createClientBottleDto.name,
          type: createClientBottleDto.type,
          category: createClientBottleDto.category,
          brand: createClientBottleDto.brand,
          color: createClientBottleDto.color,
          milliliters: createClientBottleDto.milliliters,
          height: createClientBottleDto.height,
          countryOfOrigin: createClientBottleDto.countryOfOrigin,
          manufacture: createClientBottleDto.manufacture,
          barcode: createClientBottleDto.barcode,
          QRCode: createClientBottleDto.QRCode,
          productionDate: new Date(createClientBottleDto.productionDate),
          photo: createClientBottleDto.photo,
          cost: parseFloat(createClientBottleDto.cost),
          container: createClientBottleDto.container,
          retailPrice: parseFloat(createClientBottleDto.retailPrice),
          id_user: userId,
          global_id: createClientBottleDto.global_id || randomInt(100000, 999999), // Generar un ID global aleatorio si no se proporciona
        },
      });
      await this.bottleLabelService.create({
        QR: `${newBottle.id}`,
        id_bottle: newBottle.id,
      }, clientId, userId);
      this.logger.log(`Botella creada para cliente ${clientId}: ${newBottle.name}`);

      // Emitir evento para crear contador de botellas
      const counterData: CreateCounterDto = {
        id_bottle: newBottle.id,
        id_client: clientId,
      }

      this.counterService.createCounter(counterData);

      return newBottle;
    } catch (error) {
      this.logger.error(`Error al crear botella para cliente ${clientId}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Obtiene todas las botellas de un cliente
   */
  async findAll(clientId: number, options?: { skip?: number; take?: number; filter?: any }): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const { skip = 0, take = 100, filter = {} } = options || {};

      const bottles = await tenantDb.bottleClient.findMany({
        skip,
        take,
        where: filter,
        orderBy: { name: 'asc' },
      });

      const totalCount = await tenantDb.bottleClient.count({ where: filter });

      const bottlesFilled = await Promise.all(bottles.map(async (bottle) => {
        const counter = await tenantDb.count.findFirst({
          where: { id_bottle: bottle.id },
        });
        return {
          ...bottle,
          status: counter?.status,
          quantity: counter?.number_bottles || 0,
        };
      }));
      return {
        data: bottlesFilled,
        meta: {
          total: totalCount,
          skip,
          take,
        }
      };
    } catch (error) {
      this.logger.error(`Error al obtener botellas del cliente ${clientId}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Obtiene una botella específica de un cliente
   */
  async findOne(id: number, clientId: number): Promise<any> {
    console.log("Id", id)
    console.log("ClientId", clientId)
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const bottle = await tenantDb.bottleClient.findUnique({
        where: { id },
      });

      if (!bottle) {
        return { message: `Botella con ID ${id} no encontrada para el cliente ${clientId}`, status: 404 };
      }

      return bottle;
    } catch (error) {
      this.logger.error(`Error al obtener botella del cliente ${clientId}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Actualiza una botella en la base de datos del cliente
   */
  async update(id: number, updateClientBottleDto: UpdateClientBottleDto, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      // Verificar si la botella existe
      const existingBottle = await tenantDb.bottleClient.findUnique({
        where: { id },
      });

      if (!existingBottle) {
        return { message: `Botella con ID ${id} no encontrada para el cliente ${clientId}`, status: 404 };
      }

      // Prepare data for update - remove id_user if present
      const { id_user, productionDate, cost, retailPrice, ...otherFields } = updateClientBottleDto;

      // Actualizar la botella
      const updatedBottle = await tenantDb.bottleClient.update({
        where: { id },
        data: {
          ...otherFields,
          ...(productionDate && { productionDate: new Date(productionDate) }),
          ...(cost && { cost: parseFloat(cost) }),
          ...(retailPrice && { retailPrice: parseFloat(retailPrice) })
        },
      });

      this.logger.log(`Botella actualizada para cliente ${clientId}: ${updatedBottle.name}`);
      return updatedBottle;
    } catch (error) {
      this.logger.error(`Error al actualizar botella del cliente ${clientId}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Elimina una botella de la base de datos del cliente
   */
  async remove(id: number, clientId: number) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      // Verificar si la botella existe
      const existingBottle = await tenantDb.bottleClient.findUnique({
        where: { id },
      });

      if (!existingBottle) {
        return { message: `Botella con ID ${id} no encontrada para el cliente ${clientId}`, status: 404 };
      }

      // Eliminar la botella
      await tenantDb.bottleClient.delete({
        where: { id },
      });

      this.logger.log(`Botella eliminada para cliente ${clientId}: ID ${id}`);
      return { message: `Botella con ID ${id} eliminada correctamente`, status: 200 };
    } catch (error) {
      this.logger.error(`Error al eliminar botella del cliente ${clientId}: ${error.message}`);
      throw error;
    }
  }
}