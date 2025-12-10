import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { use } from 'passport';
import { PrismaService } from 'src/prisma/prisma.service';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { SubscriptionCancelledException } from '../../common/exceptions/subscription-cancelled.exception';
import { StatusSubscription } from '@prisma/client';

@Injectable()
export class TokenService {
  private readonly logger = new Logger(TokenService.name);

  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
  ) { }

  /**
   * Valida un token JWT y devuelve la información del usuario si es válido
   */
  async validateToken(token: string) {
    try {
      // 1. Verificar la firma y decodificar el token
      const payload = this.jwtService.verify(token);

      // 2. Extraer información relevante
      const { sub: userId, email, clientId, roles, isSuperAdmin } = payload;


      // 3. Verificar si el token pertenece a un superadmin o usuario normal
      if (isSuperAdmin) {
        const isValid = await this.validateSuperAdminToken(userId, email);
        return isValid;
      } else {
        const rolesIds = roles.map(role => role.id);
        return await this.validateClientUserToken(userId, email, clientId, rolesIds);
      }
    } catch (error) {
      this.logger.error(`Error al validar token: ${error.message}`);
      throw new UnauthorizedException('Token inválido o expirado');
    }
  }

  async validatePayload(payload: any) {

    const { sub: userId, email, clientId, roles, isSuperAdmin } = payload;

    if (isSuperAdmin) {
      return await this.validateSuperAdminToken(userId, email);
    } else {
      const rolesIds = roles.map(role => role.id);
      return await this.validateClientUserToken(userId, email, clientId, rolesIds);
    }
  }

  /**
   * Valida un token de usuario cliente y verifica que el usuario aún existe y tiene los mismos permisos
   */
  private async validateClientUserToken(userId: number, email: string, clientId: number, roles: number[]) {
    try {
      // 1. Verificar que el cliente existe y está activo
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        select: { 
          id: true, 
          name: true, 
          url_db: true, 
          db_status: true,
          status_subscription: true,
          subscription_end_date: true,
          plan_type:true,
        },
      });

      if (!client) {
        this.logger.warn(`Cliente ${clientId} no encontrado`);
        throw new UnauthorizedException('Cliente no encontrado');
      }

      // Verificar si la suscripción está cancelada Y ya expiró
      if (client.status_subscription === StatusSubscription.CANCELLED) {
        const now = new Date();
        now.setHours(0, 0, 0, 0); // Resetear horas para comparar solo fechas
        
        const endDate = client.subscription_end_date ? new Date(client.subscription_end_date) : null;
        if (endDate) {
          endDate.setHours(0, 0, 0, 0); // Resetear horas
        }
        
        // Si ya pasó la fecha de finalización, bloquear acceso
        if (!endDate || now > endDate) {
          throw new SubscriptionCancelledException(
            client.id,
            'Your subscription has been cancelled. Please reactivate your plan to continue.',
            client.plan_type
          );
        }
        // Si aún no expira, permitir acceso (continuar con el flujo normal)
      }

      // Verificar que el cliente está activo
      if (client.db_status !== 'ACTIVE') {
        this.logger.warn(`Cliente ${clientId} inactivo`);
        throw new UnauthorizedException('Cliente inactivo');
      }

      // 2. Conectar a la base de datos del cliente
      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        client.id
      );

      // 3. Verificar que el usuario existe y tiene los mismos permisos
      const user = await tenantDb.user.findUnique({
        where: { id: userId },
        include: {
          userRoles: {
            select: {
              role: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          }
        },
      });

      if (!user || user.email !== email) {
        this.logger.warn(`Usuario ${userId} no encontrado o email no coincide`);
        throw new UnauthorizedException('Usuario no encontrado');
      }
      //3.1 Verificar que el usuario está activo
      if (user.status !== 'ACTIVE') {
        this.logger.warn(`Usuario ${userId} está inactivo`);
        throw new UnauthorizedException('Usuario inactivo');
      }

      // 4. Verificar que el rol sigue siendo el mismo
      if (!user.userRoles.some(userRole => roles.includes(userRole.role.id))) {
        this.logger.warn(`Rol del usuario ${userId} ha cambiado de ${roles} a otro rol`);
        throw new UnauthorizedException('Los permisos del usuario han cambiado');
      }

      // 5. Token válido, devolver información del usuario
      return {
        isValid: true,

        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          lastName: user.lastName,
          role: user.userRoles.find(userRole => roles.includes(userRole.role.id))?.role.name,
        },
        client: {
          id: client.id,
          name: client.name,
        }
      };
    } catch (error) {
      // Re-lanzar excepciones de suscripción cancelada sin capturarlas
      if (error instanceof SubscriptionCancelledException) {
        throw error;
      }
      this.logger.error(`Error al validar token de cliente: ${error.message}`);
      throw new UnauthorizedException('Token de cliente inválido');
    }
  }

  /**
   * Valida un token de superadmin y verifica que el usuario aún existe
   */
  private async validateSuperAdminToken(userId: number, email: string) {
    try {
      // Verificar que el superadmin existe
      const superAdmin = await this.prisma.super.findUnique({
        where: { id: userId },
      });

      if (!superAdmin || superAdmin.email_personal !== email) {
        this.logger.warn(`SuperAdmin ${userId} no encontrado o email no coincide`);
        throw new UnauthorizedException('SuperAdmin no encontrado');
      }

      // Token válido, devolver información del superadmin
      return {
        isValid: true,
        user: {
          id: superAdmin.id,
          email: superAdmin.username,
          name: superAdmin.name,
          isSuperAdmin: true,
        }
      };
    } catch (error) {
      this.logger.error(`Error al validar token de superadmin: ${error.message}`);
      throw new UnauthorizedException('Token de superadmin inválido');
    }
  }
}