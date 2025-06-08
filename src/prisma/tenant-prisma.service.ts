import { Injectable } from '@nestjs/common';
import { PrismaClient } from '../../prisma/node_modules/.prisma/client-tenant';

@Injectable()
export class TenantPrismaService {
  // Cache de conexiones de clientes
  private tenantConnections: Map<number, PrismaClient> = new Map();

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