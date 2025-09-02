import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantPrismaService } from '../../prisma/tenant-prisma.service';
import { CounterService } from 'src/counter/counter.service';
import { CreateCounterDto } from 'src/counter/dto/create-counter.dto';
import { ClientLabelBottleService } from 'src/client-label-bottle/client-label-bottle.service';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';

@Injectable()
export class BottleSyncService {
  private readonly logger = new Logger(BottleSyncService.name);
  
  // Almacenar progreso en memoria (alternativa a crear tabla)
  private syncProgress = new Map<string, any>();

  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
    private counterService: CounterService,
    private clientLabelBottleService: ClientLabelBottleService,
    @InjectQueue('bottle-sync') private syncQueue: Queue,
  ) { }

  /**
   * Método público que encola la sincronización y retorna inmediatamente
   */
  async syncBottlesToClient(
    clientId: number,
    userId: number,
    options?: { onlyActive?: boolean; selectedIds?: number[] },
  ) {
    try {
      // Crear un ID único para este trabajo
      const jobId = `sync-${clientId}-${Date.now()}`;
      
      // Inicializar progreso en memoria
      this.syncProgress.set(jobId, {
        status: 'PENDING',
        progress: 0,
        startedAt: new Date(),
        results: {
          created: 0,
          updated: 0,
          unchanged: 0,
          failed: 0
        }
      });
      
      // Añadir trabajo a la cola
      await this.syncQueue.add(
        'sync-bottles',
        { 
          clientId, 
          userId, 
          options, 
          jobId 
        },
        { 
          jobId,
          attempts: 3,
          removeOnComplete: true,
          removeOnFail: false
        }
      );
      
      this.logger.log(`Sincronización encolada para cliente ${clientId} con ID: ${jobId}`);
      
      return {
        message: 'Sincronización iniciada en segundo plano',
        jobId,
        status: 'PENDING'
      };
    } catch (error) {
      this.logger.error(`Error al iniciar sincronización: ${error.message}`);
      throw error;
    }
  }
  
  /**
   * Método para consultar el estado de una sincronización
   */
  async getSyncStatus(jobId: string) {
    try {
      // Primero intentar obtener del mapa en memoria
      const progressData = this.syncProgress.get(jobId);
      
      if (!progressData) {
        // Si no está en memoria, intentar obtener de Bull
        const job = await this.syncQueue.getJob(jobId);
        if (!job) {
          return { status: 'not_found', message: 'Sincronización no encontrada' };
        }
        
        const state = await job.getState();
        return {
          status: state,
          progress: 0,
          message: 'Esperando inicio'
        };
      }
      
      return progressData;
    } catch (error) {
      this.logger.error(`Error al obtener estado: ${error.message}`);
      return { status: 'error', message: error.message };
    }
  }
  
  /**
   * Actualiza el progreso de una sincronización
   * Usado internamente por el procesador
   */
  updateSyncProgress(jobId: string, data: any) {
    if (this.syncProgress.has(jobId)) {
      const current = this.syncProgress.get(jobId);
      this.syncProgress.set(jobId, { ...current, ...data });
    }
  }
  
  /**
   * Procesa la sincronización en lotes (usado por el procesador)
   */
  async processSyncInBatches(
    clientId: number,
    userId: number,
    options: { onlyActive?: boolean; selectedIds?: number[] } = {},
    jobId: string,
  ) {
    try {
      this.updateSyncProgress(jobId, { status: 'PROCESSING' });
      
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      
      // Construir filtro
      let whereClause: any = {};
      
      if (options?.onlyActive) {
        whereClause.is_active = true;
      }
      
      if (options?.selectedIds && options.selectedIds.length > 0) {
        whereClause.id = { in: options.selectedIds };
      }
      
      // Contar para calcular progreso
      const totalBottles = await this.prisma.bottle.count({
        where: whereClause,
      });
      
      if (totalBottles === 0) {
        this.updateSyncProgress(jobId, {
          status: 'COMPLETED',
          progress: 100,
          completedAt: new Date(),
          results: {
            created: 0, updated: 0, unchanged: 0, failed: 0, total: 0
          }
        });
        return;
      }
      
      // Procesar en lotes
      const BATCH_SIZE = 200;
      const batches = Math.ceil(totalBottles / BATCH_SIZE);
      
      const results = {
        created: 0,
        updated: 0,
        unchanged: 0,
        failed: 0,
        total: totalBottles
      };
      
      // Obtener estaciones una sola vez
      const existingStations = await tenantDb.typeStation.findMany({
        select: { id: true },
      });
      
      for (let batch = 0; batch < batches; batch++) {
        // Actualizar progreso
        const progress = Math.round(((batch + 1) / batches) * 100);
        this.updateSyncProgress(jobId, { 
          progress,
          status: 'PROCESSING'
        });
        
        // Obtener este lote
        const globalBottles = await this.prisma.bottle.findMany({
          where: whereClause,
          skip: batch * BATCH_SIZE,
          take: BATCH_SIZE,
        });
        
        // Obtener botellas existentes del cliente para este lote
        const clientBottles = await tenantDb.bottleClient.findMany({
          where: {
            global_id: {
              in: globalBottles.map((bottle) => bottle.id),
            },
          },
        });
        
        // Mapear para acceso rápido
        const clientBottleMap = new Map();
        clientBottles.forEach((bottle) => {
          clientBottleMap.set(bottle.global_id, bottle);
        });
        
        // Procesar cada botella
        for (const globalBottle of globalBottles) {
          try {
            // Tu código existente de procesamiento de botellas aquí
            const clientBottle = clientBottleMap.get(globalBottle.id);
            let processedBottle: any = null;
            if (!clientBottle) {
              // Crear nueva botella
              const newBottle = await tenantDb.bottleClient.create({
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
                  productionDate: globalBottle.productionDate ? new Date(globalBottle.productionDate) : null,
                  photo: globalBottle.photo,
                  cost: globalBottle.cost ? parseFloat(globalBottle.cost.toString()) : 0,
                  container: globalBottle.container,
                  retailPrice: globalBottle.retailPrice ? parseFloat(globalBottle.retailPrice.toString()) : 0,
                  id_user: userId,
                  global_id: globalBottle.id,
                },
              });
              
              await tenantDb.bottleClient.update({
                where: { id: newBottle.id },
                data: { QRCode: `${newBottle.id}` },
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

              await this.counterService.createCounter(counterEventData);
              processedBottle = newBottle;
              results.created++;
            } else {
              // Actualizar si necesario
              if (new Date(clientBottle.last_synced) < new Date(globalBottle.updatedAt)) {
                const updatedBottle = await tenantDb.bottleClient.update({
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
                    productionDate: globalBottle.productionDate ? new Date(globalBottle.productionDate) : null,
                    photo: globalBottle.photo,
                    cost: globalBottle.cost ? parseFloat(globalBottle.cost.toString()) : null,
                    container: globalBottle.container,
                    retailPrice: globalBottle.retailPrice ? parseFloat(globalBottle.retailPrice.toString()) : null,
                  },
                });
                
                await tenantDb.bottleClient.update({
                  where: { id: updatedBottle.id },
                  data: { QRCode: `${updatedBottle.id}` },
                });
                
                processedBottle = updatedBottle;
                results.updated++;
              } else {
                results.unchanged++;
              }
            }

            if (processedBottle && !clientBottle) {
              // Configurar estaciones para botellas nuevas
              await this.createStationConfigsForNewBottle(
                tenantDb,
                processedBottle.id,
                existingStations,
              );
            }
          } catch (bottleError) {
            this.logger.error(`Error al procesar botella ${globalBottle.id}: ${bottleError.message}`);
            results.failed++;
          }
          
          // Actualizar resultados en progreso después de cada botella
          this.updateSyncProgress(jobId, { results });
        }
      }
      
      // Finalizar sincronización
      this.updateSyncProgress(jobId, {
        status: 'COMPLETED',
        progress: 100,
        completedAt: new Date(),
        results
      });
      
      // Mantener los resultados por 30 minutos y luego limpiarlos
      setTimeout(() => {
        this.syncProgress.delete(jobId);
      }, 30 * 60 * 1000);
      
      this.logger.log(`Sincronización completada para cliente ${clientId}: ${JSON.stringify(results)}`);
    } catch (error) {
      this.updateSyncProgress(jobId, {
        status: 'FAILED',
        error: error.message,
        completedAt: new Date()
      });
      
      this.logger.error(`Error en sincronización para cliente ${clientId}: ${error.message}`);
      throw error;
    }
  }

  // Método existente para configurar estaciones
  private async createStationConfigsForNewBottle(
    tenantDb: any,
    bottleId: number,
    stations: { id: number }[],
  ) {
    // Tu código existente...
  }
}