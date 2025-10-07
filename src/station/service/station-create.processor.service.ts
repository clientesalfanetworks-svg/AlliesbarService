import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { StationCreateService } from './station-create.service';

@Processor('station-create')
export class StationCreateProcessor {
  private readonly logger = new Logger(StationCreateProcessor.name);

  constructor(private readonly stationCreateService: StationCreateService) {}

  @Process('create-station')
  async handleCreateStation(job: Job) {
    const { clientId, userId, stationId, jobId } = job.data;
    this.logger.log(`Processing create-station job ${jobId} for client ${clientId}, station ${stationId}`);
    try {
      const result = await this.stationCreateService.processCreateConfigurations(clientId, userId, stationId, jobId);
      return { success: true, result };
    } catch (error) {
      this.logger.error(`create-station job ${jobId} failed: ${error.message}`);
      throw error;
    }
  }
}