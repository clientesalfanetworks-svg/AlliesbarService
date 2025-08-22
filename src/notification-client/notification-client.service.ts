import { Injectable, Logger } from '@nestjs/common';
import { CreateNotificationClientDto } from './dto/create-notification-client.dto';
import { UpdateNotificationClientDto } from './dto/update-notification-client.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';

@Injectable()
export class NotificationClientService {
  private readonly logger = new Logger(NotificationClientService.name);

  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
  ) { }
  async create(createNotificationClientDto: CreateNotificationClientDto, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const newNotificationClient = await tenantDb.notificationClient.create({
        data: {
          message: createNotificationClientDto.message,
          status: createNotificationClientDto.status,
        },
      });
      this.logger.log(`Notification created: ${newNotificationClient.id}`);
      return newNotificationClient;
    } catch (error) {
      this.logger.error(`Error creating notification: ${error.message}`, error.stack);
      throw new Error(`Failed to create notification: ${error.message}`);
    }
  }

  async findAll(clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.notificationClient.findMany({
        orderBy: {
          createdAt: 'desc',
        },
      });

      if (response.length === 0) {
        return {
          status: 404,
          message: 'No notifications found',
        };
      }
      return response;
    } catch (error) {
      console.log("Error fetching notifications++++++++++++:", error);
      this.logger.error(`Error fetching notifications: ${error.message}`, error.stack);
      throw new Error(`Failed to fetch notifications: ${error.message}`);
    }
  }

  async findOne(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = tenantDb.notificationClient.findUnique({
        where: { id },
      });
      if (!response) {
        return {
          status: 404,
          message: `Notification with ID ${id} not found`,
        };
      }
      return response;
    } catch (error) {
      this.logger.error(`Error fetching notification with ID ${id}: ${error.message}`, error.stack);
      throw new Error(`Failed to fetch notification with ID ${id}: ${error.message}`);
    }
  }

  async update(id: number, updateNotificationClientDto: UpdateNotificationClientDto, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const existingNotification = await this.findOne(id, clientId);
      if (!existingNotification || existingNotification.status === 404) {
        return existingNotification;
      }
      const updatedNotificationClient = await tenantDb.notificationClient.update({
        where: { id },
        data: {
          message: updateNotificationClientDto.message,
          status: updateNotificationClientDto.status,
        },
      });
      this.logger.log(`Notification updated: ${updatedNotificationClient.id}`);
      return updatedNotificationClient;
    } catch (error) {
      this.logger.error(`Error updating notification with ID ${id}: ${error.message}`, error.stack);
      throw new Error(`Failed to update notification with ID ${id}: ${error.message}`);

    }
  }

  async remove(id: number, clientId: number): Promise<any> {

    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const existingNotification = await this.findOne(id, clientId);
      if (!existingNotification || existingNotification.status === 404) {
        return existingNotification;
      }
      const deletedNotificationClient = await tenantDb.notificationClient.delete({
        where: { id },
      });
      this.logger.log(`Notification deleted: ${deletedNotificationClient.id}`);
      return deletedNotificationClient;

    } catch (error) {
      this.logger.error(`Error deleting notification with ID ${id}: ${error.message}`, error.stack);

    }
  }
}
