import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { TokenService } from '../token/token.service';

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
        },
      });

      if (!client || client.db_status !== 'ACTIVE') {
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
