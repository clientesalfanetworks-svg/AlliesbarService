import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
  ) {}

  /**
   * Creates a notification in the super database and propagates it to all client databases
   */
  async create(createNotificationDto: CreateNotificationDto) {
    try {
      // First, create the notification in the super database
      const notification = await this.prisma.notification.create({
        data: {
          message: createNotificationDto.message,
          status: createNotificationDto.status,
          id_super:createNotificationDto.id_super          // Add other fields from the DTO as needed
        }
      });

      // Now propagate to all clients
      await this.propagateToAllClients({
        message: notification.message,
      });

      this.logger.log(`Notification created and propagated: ${notification.message}`);
      return notification;
    } catch (error) {
      this.logger.error(`Error creating notification: ${error.message}`);
      throw error;
    }
  }

  /**
   * Fetches all clients and propagates a notification to their databases
   */
  private async propagateToAllClients(notificationData: { message: string }) {
    try {
      // Get all clients
      const clients = await this.prisma.client.findMany({
        select: { id: true, url_db: true },
      });

      // For each client, create the notification in their database
      const propagationPromises = clients.map(client => {
        return this.createNotificationForClient(client.id, client.url_db as string, notificationData);
      });

      // Wait for all propagations to complete
      await Promise.all(propagationPromises);
      
      this.logger.log(`Notification propagated to ${clients.length} clients`);
    } catch (error) {
      this.logger.error(`Error propagating notification to clients: ${error.message}`);
      throw error;
    }
  }

  /**
   * Creates a notification in a specific client's database
   */
  private async createNotificationForClient(clientId: number, dbUrl: string, data: { message: string }) {
    try {
      const tenantDb = await this.tenantPrisma.getTenantConnection(dbUrl, clientId);
      
      await tenantDb.notificationClient.create({
        data: {
          message: data.message,
          status: 'UNREAD', // Default status for new notifications
        }
      });
      
      this.logger.log(`Notification created for client ${clientId}`);
    } catch (error) {
      this.logger.error(`Failed to create notification for client ${clientId}: ${error.message}`);
      // We don't throw here to prevent one client failure from stopping others
    }
  }

  /**
   * Retrieves all notifications from the super database
   */
  async findAll() {
    try {
      return await this.prisma.notification.findMany({
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      this.logger.error(`Error fetching notifications: ${error.message}`);
      throw error;
    }
  }

  /**
   * Retrieves a specific notification from the super database
   */
  async findOne(id: number) {
    try {
      const notification = await this.prisma.notification.findUnique({
        where: { id },
      });
      
      if (!notification) {
        return { message: `Notification with ID ${id} not found`, status: 404 };
      }
      
      return notification;
    } catch (error) {
      this.logger.error(`Error fetching notification ${id}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Updates a notification in the super database and all client databases
   */
  async update(id: number, updateNotificationDto: UpdateNotificationDto) {
    try {
      // First, check if notification exists
      const existingNotification = await this.prisma.notification.findUnique({
        where: { id },
      });
      
      if (!existingNotification) {
        return { message: `Notification with ID ${id} not found`, status: 404 };
      }
      
      // Update in super database
      const updatedNotification = await this.prisma.notification.update({
        where: { id },
        data: {
          message: updateNotificationDto.message,
        },
      });

      // Update in all client databases
      await this.updateInAllClients({
        oldMessage: existingNotification.message,
        newMessage: updateNotificationDto.message || existingNotification.message,
      });

      return updatedNotification;
    } catch (error) {
      this.logger.error(`Error updating notification ${id}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Updates a notification in all client databases
   */
  private async updateInAllClients(data: { oldMessage: string, newMessage: string }) {
    try {
      // Get all clients
      const clients = await this.prisma.client.findMany({
        select: { id: true, url_db: true },
      });

      // For each client, update the notification
      const updatePromises = clients.map(client => {
        return this.updateNotificationForClient(client.id, client.url_db as string, data);
      });

      // Wait for all updates to complete
      await Promise.all(updatePromises);
      
      this.logger.log(`Notification updated in ${clients.length} clients`);
    } catch (error) {
      this.logger.error(`Error updating notification in clients: ${error.message}`);
      throw error;
    }
  }

  /**
   * Updates a notification in a specific client's database
   */
  private async updateNotificationForClient(clientId: number, dbUrl: string, data: { oldMessage: string, newMessage: string }) {
    try {
      const tenantDb = await this.tenantPrisma.getTenantConnection(dbUrl, clientId);
      
      // Find the notification by matching the message
      const clientNotifications = await tenantDb.notificationClient.findMany({
        where: {
          message: data.oldMessage,
        },
      });
      
      if (clientNotifications.length > 0) {
        // Update all matching notifications
        await Promise.all(
          clientNotifications.map(notification => 
            tenantDb.notificationClient.update({
              where: { id: notification.id },
              data: { message: data.newMessage },
            })
          )
        );
        this.logger.log(`Updated ${clientNotifications.length} notifications for client ${clientId}`);
      } else {
        // If not found, create it
        await tenantDb.notificationClient.create({
          data: {
            message: data.newMessage,
            status: 'UNREAD',
          },
        });
        this.logger.log(`Notification created for client ${clientId} during update operation`);
      }
    } catch (error) {
      this.logger.error(`Failed to update notification for client ${clientId}: ${error.message}`);
    }
  }

  /**
   * Removes a notification from the super database and all client databases
   */
  async remove(id: number) {
    try {
      // First, get the notification so we have data to find it in client dbs
      const notification = await this.prisma.notification.findUnique({
        where: { id },
      });
      
      if (!notification) {
        return { message: `Notification with ID ${id} not found`, status: 404 };
      }
      
      // Delete from super database
      await this.prisma.notification.delete({
        where: { id },
      });

      // Delete from all client databases
      await this.removeFromAllClients(notification.message);

      return { message: `Notification with ID ${id} deleted successfully`, status: 200 };
    } catch (error) {
      this.logger.error(`Error removing notification ${id}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Removes a notification from all client databases
   */
  private async removeFromAllClients(message: string) {
    try {
      // Get all clients
      const clients = await this.prisma.client.findMany({
        select: { id: true, url_db: true },
      });

      // For each client, delete the notification
      const deletePromises = clients.map(client => {
        return this.removeNotificationFromClient(client.id, client.url_db as string, message);
      });

      // Wait for all deletions to complete
      await Promise.all(deletePromises);
      
      this.logger.log(`Notification removed from ${clients.length} clients`);
    } catch (error) {
      this.logger.error(`Error removing notification from clients: ${error.message}`);
      throw error;
    }
  }

  /**
   * Removes a notification from a specific client's database
   */
  private async removeNotificationFromClient(clientId: number, dbUrl: string, message: string) {
    try {
      const tenantDb = await this.tenantPrisma.getTenantConnection(dbUrl, clientId);
      
      // Find notifications with matching message
      const clientNotifications = await tenantDb.notificationClient.findMany({
        where: { message },
      });
      
      if (clientNotifications.length > 0) {
        // Delete all matching notifications
        await Promise.all(
          clientNotifications.map(notification => 
            tenantDb.notificationClient.delete({
              where: { id: notification.id },
            })
          )
        );
        this.logger.log(`Removed ${clientNotifications.length} notifications for client ${clientId}`);
      } else {
        this.logger.log(`No matching notifications found for client ${clientId}`);
      }
    } catch (error) {
      this.logger.error(`Failed to remove notification for client ${clientId}: ${error.message}`);
    }
  }

  /**
   * Gets notifications for a specific client
   */
  async getClientNotifications(clientId: number): Promise<any[]> {
    try {
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        select: { url_db: true },
      });

      if (!client?.url_db) {
        throw new Error(`Client with ID ${clientId} not found or without database URL`);
      }

      const tenantDb = await this.tenantPrisma.getTenantConnection(client.url_db as string, clientId);
      
      return await tenantDb.notificationClient.findMany({
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      this.logger.error(`Error fetching notifications for client ${clientId}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Updates the status of a notification for a specific client
   */
  async updateClientNotificationStatus(clientId: number, notificationId: number, status: 'READ' | 'UNREAD'): Promise<any> {
    try {
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        select: { url_db: true },
      });

      if (!client?.url_db) {
        throw new Error(`Client with ID ${clientId} not found or without database URL`);
      }

      const tenantDb = await this.tenantPrisma.getTenantConnection(client.url_db as string, clientId);
      
      return await tenantDb.notificationClient.update({
        where: { id: notificationId },
        data: { status },
      });
    } catch (error) {
      this.logger.error(`Error updating notification status for client ${clientId}: ${error.message}`);
      throw error;
    }
  }
}