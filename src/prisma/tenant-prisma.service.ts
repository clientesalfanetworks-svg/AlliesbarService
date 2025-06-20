import { Injectable, Logger } from '@nestjs/common';
import { PrismaClient } from '../../prisma/node_modules/.prisma/client-tenant';
import { PrismaService } from './prisma.service';

@Injectable()
export class TenantPrismaService {
  // Cache de conexiones de clientes
  private readonly logger = new Logger(TenantPrismaService.name);
  private tenantConnections = new Map();

  constructor(private prisma: PrismaService) {}

  /**
   * Obtiene la conexión a la base de datos de un cliente específico
   * @param clientId ID del cliente
   * @returns Conexión Prisma a la base de datos del cliente
   */
  async getClientDbConnection(clientId: number): Promise<PrismaClient> {
    try {
      // 1. Buscar el cliente en la base de datos principal
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        select: { url_db: true },
      });

      // 2. Verificar si el cliente existe y tiene URL de base de datos
      if (!client?.url_db) {
        throw new Error(`Cliente con ID ${clientId} no encontrado o sin base de datos`);
      }

      // 3. Obtener la conexión usando la función existente
      return this.getTenantConnection(client.url_db as string, clientId);
    } catch (error) {
      this.logger.error(`Error al obtener conexión para cliente ${clientId}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Obtiene o crea una instancia de Prisma para un cliente específico
   * @param connectionUrl - URL de conexión a la base de datos del cliente
   * @param clientId - ID del cliente
   */
  async getTenantConnection(connectionUrl: string, clientId: number): Promise<PrismaClient> {
    // Verificar si ya existe en la caché
    if (this.tenantConnections.has(clientId)) {
      return this.tenantConnections.get(clientId)!;
    }

    // Crear nueva instancia para este cliente
    const tenantPrisma = new PrismaClient({
      datasources: {
        db: { url: connectionUrl },
      },
    });

    // Establecer conexión
    await tenantPrisma.$connect();
    
    // Guardar en caché
    this.tenantConnections.set(clientId, tenantPrisma);
    
    return tenantPrisma;
  }

  /**
   * Libera una conexión de cliente
   */
  async releaseTenantConnection(clientId: number): Promise<void> {
    const connection = this.tenantConnections.get(clientId);
    if (connection) {
      await connection.$disconnect();
      this.tenantConnections.delete(clientId);
    }
  }
}