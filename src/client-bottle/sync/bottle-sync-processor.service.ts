import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { BottleSyncService } from './bottle-sync.service';

@Processor('bottle-sync')
export class BottleSyncProcessor {
  private readonly logger = new Logger(BottleSyncProcessor.name);

  constructor(private bottleSyncService: BottleSyncService) {}

  @Process('sync-bottles')
  async handleSyncBottles(job: Job) {
    const { clientId, userId, options, jobId } = job.data;
    
    this.logger.log(`Procesando sincronización para cliente ${clientId} (Job ID: ${jobId})`);
    
    try {
      // Delegar el procesamiento real al servicio
      await this.bottleSyncService.processSyncInBatches(
        clientId,
        userId,
        options,
        jobId
      );
      
      return { success: true };
    } catch (error) {
      this.logger.error(`Error en sincronización: ${error.message}`);
      throw error;
    }
  }
}