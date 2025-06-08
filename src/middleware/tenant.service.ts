import { Injectable, NestMiddleware, NotFoundException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
  ) {}

  async use(req: Request, res: Response, next: NextFunction) {
    // Obtener el ID del cliente desde headers, params o token
    const clientId = req.headers['x-client-id'] || req.params.clientId;
    
    if (!clientId) {
      return res.status(400).json({
        statusCode: 400,
        message: 'Client ID is required',
      });
    }

    try {
      // Buscar el cliente en la base de datos principal
      const client = await this.prisma.client.findUnique({
        where: { id: Number(clientId) },
        select: {
          id: true,
          name: true,
          url_db: true,
          db_status: true,
        },
      });

      if (!client) {
        throw new NotFoundException(`Client with ID ${clientId} not found`);
      }

      if (client.db_status !== 'ACTIVE') {
        return res.status(403).json({
          statusCode: 403,
          message: `Client database is ${client.db_status}`,
        });
      }

      // Verificar que la URL de la base de datos no sea nula
      if (!client.url_db) {
        return res.status(500).json({
          statusCode: 500,
          message: 'Client database URL is missing',
        });
      }
      // Obtener conexión a la base de datos del cliente
      const tenantConnection = await this.tenantPrisma.getTenantConnection(
        client.url_db,
        client.id,
      );

      // Adjuntar la conexión y datos del cliente al request
      req['clientDb'] = tenantConnection;
      req['clientInfo'] = {
        id: client.id,
        name: client.name,
      };

      next();
    } catch (error) {
      return res.status(500).json({
        statusCode: 500,
        message: `Error connecting to client database: ${error.message}`,
      });
    }
  }
}