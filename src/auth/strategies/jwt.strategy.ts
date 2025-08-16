import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service';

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
    console.log('Validate I', payload);
    // Verificamos que el cliente exista y esté activo
    const client = await this.prismaService.client.findUnique({
      where: { id: payload.clientId },
      select: {
        id: true,
        db_status: true,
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
      roles: payload.roles,
    };
  }
}
