import { Injectable, Logger } from '@nestjs/common';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';

@Injectable()
export class StationCreateService {
  private readonly logger = new Logger(StationCreateService.name);

  // Almacenar progreso en memoria similar a BottleSyncService
  private creationProgress = new Map<string, any>();

  constructor(private tenantPrisma: TenantPrismaService) { }

  /**
   * Obtiene el estado actual de un trabajo de creación de estación
   */
  async getCreationStatus(jobId: string) {
    try {
      const progressData = this.creationProgress.get(jobId);

      if (!progressData) {
        return { status: 'not_found', message: 'Trabajo de creación no encontrado' };
      }

      return progressData;
    } catch (error) {
      this.logger.error(`Error al obtener estado: ${error.message}`);
      return { status: 'error', message: error.message };
    }
  }

  /**
   * Actualiza el progreso de creación
   */
  updateCreationProgress(jobId: string, data: any) {
    if (this.creationProgress.has(jobId)) {
      const current = this.creationProgress.get(jobId);
      this.creationProgress.set(jobId, { ...current, ...data });
    } else {
      this.creationProgress.set(jobId, data);
    }
  }

  /**
   * Procesa la creación de bottleConfigStation para una estación en background
   */
  async processCreateConfigurations(clientId: number, userId: number, stationId: number, jobId?: string) {
    const start = Date.now();
    this.logger.log(`Starting station-config creation job ${jobId} for client ${clientId}, station ${stationId}`);

    try {
      // Inicializar el registro de progreso
      if (!jobId) {
        this.logger.error('Job ID is undefined');
        return;
      }
      this.updateCreationProgress(jobId, {
        status: 'PROCESSING',
        progress: 0,
        startedAt: new Date(),
        results: {
          created: 0,
          failed: 0,
          total: 0
        }
      });

      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const availablesBottlesClient = await tenantDb.bottleClient.findMany();

      // Actualizar total
      this.updateCreationProgress(jobId, {
        results: { total: availablesBottlesClient.length }
      });

      let created = 0;
      let failed = 0;

      for (let i = 0; i < availablesBottlesClient.length; i++) {
        const bottle = availablesBottlesClient[i];

        try {
          await tenantDb.bottleConfigStation.create({
            data: {
              id_bottle_client: bottle.id,
              id_type_station: stationId,
              min_stock: 0, // valor predeterminado
            },
          });
          created++;
        } catch (error: any) {
          // Si falla una, seguimos con las demás (loguear)
          this.logger.warn(`Failed to create config for bottle ${bottle.id} on station ${stationId}: ${error.message}`);
          failed++;
        }

        // Actualizar progreso después de cada lote de 10% o cada 20 botellas
        if (i % Math.max(20, Math.floor(availablesBottlesClient.length / 10)) === 0 || i === availablesBottlesClient.length - 1) {
          const progress = Math.round(((i + 1) / availablesBottlesClient.length) * 100);
          this.updateCreationProgress(jobId, {
            progress,
            results: {
              created,
              failed,
              total: availablesBottlesClient.length
            }
          });
        }
      }

      const took = Date.now() - start;

      // Actualización final
      this.updateCreationProgress(jobId, {
        status: 'COMPLETED',
        progress: 100,
        completedAt: new Date(),
        results: {
          created,
          failed,
          total: availablesBottlesClient.length
        },
        took
      });

      // Mantener los resultados por 30 minutos y luego limpiarlos
      setTimeout(() => {
        this.creationProgress.delete(jobId);
      }, 30 * 60 * 1000);

      this.logger.log(`Station-config job ${jobId} completed. created=${created} total=${availablesBottlesClient.length} took=${took}ms`);
      return { created, total: availablesBottlesClient.length, took };
    } catch (error) {
      if (!jobId) {
        this.logger.error('Job ID is undefined');
        return;
      }
      this.updateCreationProgress(jobId, {
        status: 'FAILED',
        error: error.message,
        completedAt: new Date()
      });

      this.logger.error(`Job ${jobId} failed: ${error.message}`);
      throw error;
    }
  }
}