import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { SubscriptionCancelledException } from '../../common/exceptions/subscription-cancelled.exception';
import { StatusSubscription } from '@prisma/client';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private prismaService: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'alliesbar-secret-key',
    });
  }

  async validate(payload: any) {
    try {
      if (payload.isSuperAdmin) {
        return this.validateSuperAdminToken(payload);
      } else {
        return this.validateClientUserToken(payload);
      }

    } catch (error) {
      console.error('ERROR AQUI+++++++++++:', error);
      throw new UnauthorizedException('Token inválido');
    }

  }

  private async validateClientUserToken(payload: any) {
    try {
      // Verificar que el cliente existe y está activo
      const client = await this.prismaService.client.findUnique({
        where: { id: payload.clientId },
        select: {
          id: true,
          db_status: true,
          db_name: true,
          status_subscription: true,
          subscription_end_date: true,
          plan_type:true,
        },
      });

      if (!client) {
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
            client.plan_type || 'monthly',
          );
        }
        // Si aún no expira, permitir acceso (continuar con el flujo normal)
      }

      // Verificar que el cliente está activo
      if (client.db_status !== 'ACTIVE') {
        throw new UnauthorizedException('Cliente no disponible');
      }

      // Devolvemos los datos que estarán disponibles en req.user
      return {
        userId: payload.sub,
        email: payload.email,
        name: payload.name,
        role: payload.role,
        clientId: payload.clientId,
        db_name: client.db_name,
        roles: payload.roles,
      };
    } catch (error) {
      // Si ya es una excepción específica, la re-lanzamos
      if (error instanceof SubscriptionCancelledException) {
        throw error;
      }
      console.error('ERROR AQUI+++++++++++:', error);
      throw new UnauthorizedException('Token inválido');
    }
  }

  private async validateSuperAdminToken(payload: any) {
    try {
      // Verificar que el superadmin existe
      const superAdmin = await this.prismaService.super.findUnique({
        where: { id: payload.sub },
      });

      if (!superAdmin || superAdmin.email_personal !== payload.email) {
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
      throw new UnauthorizedException('Token de superadmin inválido');
    }
  }
}
