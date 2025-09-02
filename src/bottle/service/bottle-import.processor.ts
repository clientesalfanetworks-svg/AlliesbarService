import { Process, Processor, OnQueueActive, OnQueueCompleted, OnQueueFailed } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { BottleImportService } from '../service/import.service';

@Processor('bottle-import')
export class BottleImportProcessor {
  private readonly logger = new Logger(BottleImportProcessor.name);

  constructor(private bottleImportService: BottleImportService) {}

  @Process('import-bottles')
  async handleImportBottles(job: Job) {
    const { fileData, superAdminId, jobId } = job.data;
    
    this.logger.log(`Iniciando procesamiento de importación CSV (Job ID: ${jobId})`);
    
    try {
      // Procesar el archivo
      const result = await this.bottleImportService.processImportFromCsv(
        fileData,
        superAdminId,
        jobId
      );
      
      this.logger.log(`Importación CSV completada (Job ID: ${jobId})`);
      return { success: true, result };
    } catch (error) {
      this.logger.error(`Error en importación CSV (Job ID: ${jobId}): ${error.message}`);
      throw error;
    }
  }

  @OnQueueActive()
  onActive(job: Job) {
    this.logger.log(`Procesando trabajo ${job.id} de tipo ${job.name}`);
  }

  @OnQueueCompleted()
  onCompleted(job: Job) {
    this.logger.log(`Trabajo ${job.id} completado con éxito`);
  }

  @OnQueueFailed()
  onFailed(job: Job, error: Error) {
    this.logger.error(`Trabajo ${job.id} falló: ${error.message}`);
  }
}