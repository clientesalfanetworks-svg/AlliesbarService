import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantPrismaService } from '../../prisma/tenant-prisma.service';
import { CounterService } from 'src/counter/counter.service';
import { CreateCounterDto } from 'src/counter/dto/create-counter.dto';
import { ClientLabelBottleService } from 'src/client-label-bottle/client-label-bottle.service';

@Injectable()
export class BottleSyncService {
  private readonly logger = new Logger(BottleSyncService.name);

  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
    private counterService: CounterService,
    private clientLabelBottleService: ClientLabelBottleService,
  ) { }

  /**
   * Sincroniza botellas del catálogo global a la base de datos del cliente
   * @param clientId ID del cliente
   * @param options Opciones de sincronización
   */
  async syncBottlesToClient(
    clientId: number,
    userId: number,
    options?: { onlyActive?: boolean; selectedIds?: number[] },
  ) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      // 2. Determinar qué botellas sincronizar
      let whereClause: any = {};

      // Filtrar por botellas activas si se especifica
      if (options?.onlyActive) {
        whereClause.is_active = true;
      }

      // Filtrar por IDs específicos si se proporcionan
      if (options?.selectedIds && options.selectedIds.length > 0) {
        whereClause.id = { in: options.selectedIds };
      }

      // 3. Obtener las botellas globales a sincronizar
      const globalBottles = await this.prisma.bottle.findMany({
        where: whereClause,
      });

      // 4. Obtener las botellas actuales del cliente que tienen relación con las globales
      const clientBottles = await tenantDb.bottleClient.findMany({
        where: {
          global_id: {
            in: globalBottles.map((bottle) => bottle.id),
          },
        },
      });

      // 5. Crear mapeo para referencia rápida
      const clientBottleMap = new Map();
      clientBottles.forEach((bottle) => {
        clientBottleMap.set(bottle.global_id, bottle);
      });

      // 6. Procesar cada botella global
      const results = {
        created: 0,
        updated: 0,
        unchanged: 0,
        failed: 0,
      };

      // 7. Obtener todas las estaciones existentes para crear configuraciones
      const existingStations = await tenantDb.typeStation.findMany({
        select: { id: true },
      });

      for (const globalBottle of globalBottles) {
        try {
          const clientBottle = clientBottleMap.get(globalBottle.id);
          let processedBottle: any = null;
          if (!clientBottle) {
            // La botella no existe en el cliente, crear nueva
            const newBottle = await tenantDb.bottleClient.create({
              data: {
                name: globalBottle.name,
                type: globalBottle.type as any, // Convert TypeBottle to TypeBottleClient
                category: globalBottle.category as any,
                brand: globalBottle.brand,
                color: globalBottle.color,
                milliliters: globalBottle.milliliters,
                height: globalBottle.height,
                countryOfOrigin: globalBottle.countryOfOrigin,
                manufacture: globalBottle.manufacture,
                barcode: globalBottle.barcode,
                QRCode: globalBottle.QRCode,
                productionDate:
                  globalBottle.productionDate ?
                    new Date(globalBottle.productionDate) :
                    null,
                photo: globalBottle.photo, // Asumiendo que image_url es el campo correcto
                cost: globalBottle.cost ? parseFloat(globalBottle.cost.toString()) : 0,
                container: globalBottle.container,
                retailPrice: globalBottle.retailPrice ? parseFloat(globalBottle.retailPrice.toString()) : 0,
                id_user: userId,
                global_id: globalBottle.id, // ID de la botella en el catálogo maestro
              },
            });
            await tenantDb.bottleClient.update({
              where: { id: newBottle.id },
              data: { QRCode: `${newBottle.id}` }, // Actualizar QRCode con el ID de la botella
            });
            await this.clientLabelBottleService.create(
              {
                QR: `${newBottle.id}`,
                id_bottle: newBottle.id,
              },
              clientId,
            );

            const counterEventData: CreateCounterDto = {
              id_bottle: newBottle.id,
              id_client: clientId,
            };

            this.counterService.createCounter(counterEventData);
            processedBottle = newBottle;
            results.created++;
          } else {
            // La botella existe, actualizar si es necesario
            if (
              new Date(clientBottle.last_synced) <
              new Date(globalBottle.updatedAt)
            ) {
              const newBottle = await tenantDb.bottleClient.update({
                where: { id: clientBottle.id },
                data: {
                  name: globalBottle.name,
                  type: globalBottle.type as any,
                  category: globalBottle.category as any,
                  brand: globalBottle.brand,
                  color: globalBottle.color,
                  milliliters: globalBottle.milliliters,
                  height: globalBottle.height,
                  countryOfOrigin: globalBottle.countryOfOrigin,
                  manufacture: globalBottle.manufacture,
                  barcode: globalBottle.barcode,
                  QRCode: globalBottle.QRCode,
                  productionDate:
                    globalBottle.productionDate ?
                      new Date(globalBottle.productionDate) : null,
                  photo: globalBottle.photo, // Asumiendo que image_url es el campo correcto
                  cost: globalBottle.cost ? parseFloat(globalBottle.cost.toString()) : null,
                  container: globalBottle.container,
                  retailPrice: globalBottle.retailPrice ? parseFloat(globalBottle.retailPrice.toString()) : null,
                },
              });
              await tenantDb.bottleClient.update({
                where: { id: newBottle.id },
                data: { QRCode: `${newBottle.id}` },
              });
              processedBottle = newBottle;
              results.updated++;
            } else {
              results.unchanged++;
            }
          }
          if (processedBottle && !clientBottle) {
            // Solo para botellas nuevas
            await this.createStationConfigsForNewBottle(
              tenantDb,
              processedBottle.id,
              existingStations,
            );
          }
        } catch (bottleError) {
          this.logger.error(
            `Error al sincronizar botella ${globalBottle.id}: ${bottleError.message}`,
          );
          results.failed++;
        }
      }

      this.logger.log(
        `Sincronización completada para cliente ${clientId}: ${JSON.stringify(results)}`,
      );
      return {
        message: 'Sincronización completada',
        results,
        status: 200,
      };
    } catch (error) {
      this.logger.error(
        `Error en la sincronización de botellas para cliente ${clientId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Crea configuraciones de estación para una nueva botella
   * @param tenantDb Conexión a la base de datos del cliente
   * @param bottleId ID de la botella recién creada
   * @param stations Lista de estaciones existentes
   */
  private async createStationConfigsForNewBottle(
    tenantDb: any,
    bottleId: number,
    stations: { id: number }[],
  ) {
    try {
      this.logger.log(
        `Creando configuraciones de estación para botella ${bottleId} en ${stations.length} estaciones`,
      );

      const createConfigPromises = stations.map(async (station) => {
        try {
          // Verificar si ya existe la configuración (por si acaso)
          const existingConfig = await tenantDb.bottleConfigStation.findFirst({
            where: {
              id_bottle_client: bottleId,
              id_type_station: station.id,
            },
          });

          if (!existingConfig) {
            await tenantDb.bottleConfigStation.create({
              data: {
                id_bottle_client: bottleId,
                id_type_station: station.id,
                min_stock: 5, // Valor por defecto
              },
            });
            this.logger.debug(
              `Configuración creada para botella ${bottleId} en estación ${station.id}`,
            );
          } else {
            this.logger.debug(
              `Configuración ya existe para botella ${bottleId} en estación ${station.id}`,
            );
          }
        } catch (configError) {
          this.logger.error(
            `Error al crear configuración para botella ${bottleId} en estación ${station.id}: ${configError.message}`,
          );
          // No lanzamos el error para que no interrumpa el proceso de otras configuraciones
        }
      });

      await Promise.all(createConfigPromises);
      this.logger.log(
        `Configuraciones de estación completadas para botella ${bottleId}`,
      );
    } catch (error) {
      this.logger.error(
        `Error al crear configuraciones de estación para botella ${bottleId}: ${error.message}`,
      );
      // No lanzamos el error para que no interrumpa todo el proceso de sincronización
    }
  }
  id;
}
