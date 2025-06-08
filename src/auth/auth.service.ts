import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { LoginDto } from './dto/create-auth.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
    private jwtService: JwtService,
  ) {}

  /**
   * Autenticación de usuario en la base de datos del cliente
   */
  async login(loginDto: LoginDto) {
    try {
      // 1. Obtener información del cliente
      const client = await this.prisma.client.findUnique({
        where: { id: Number(loginDto.clientId) },
        select: {
          id: true,
          name: true,
          url_db: true,
          db_status: true,
        },
      });

      if (!client) {
        throw new UnauthorizedException('Cliente no encontrado');
      }

      if (client.db_status !== 'ACTIVE') {
        throw new UnauthorizedException(`Base de datos de cliente no disponible: ${client.db_status}`);
      }

      // 2. Conectar a la base de datos del cliente
      if (!client.url_db) {
        throw new UnauthorizedException('La URL de la base de datos del cliente no está configurada');
      }
      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        client.id,
      );

      // 3. Buscar el usuario en la base de datos del cliente
      const user = await tenantDb.user.findUnique({
        where: { email: loginDto.email },
        include: { typeUser: true },
      });

      if (!user) {
        throw new UnauthorizedException('Credenciales inválidas');
      }

      // 4. Verificar contraseña (asumiendo que se implementará más adelante)
      // En un entorno real, verificaríamos la contraseña con bcrypt
      // const isPasswordValid = await bcrypt.compare(loginDto.password, user.password);
      // if (!isPasswordValid) {
      //   throw new UnauthorizedException('Credenciales inválidas');
      // }
      
      // Por ahora, para pruebas, consideramos válida cualquier contraseña
      this.logger.log(`Usuario ${user.email} autenticado en cliente ${client.name}`);

      // 5. Generar token JWT
      const payload = {
        sub: user.id,
        email: user.email,
        name: `${user.name} ${user.lastName}`,
        role: user.typeUser.type,
        clientId: client.id,
      };

      return {
        access_token: this.jwtService.sign(payload),
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          lastName: user.lastName,
          role: user.typeUser.type,
        },
        client: {
          id: client.id,
          name: client.name,
        },
      };
    } catch (error) {
      this.logger.error(`Error de autenticación: ${error.message}`);
      throw error;
    }
  }
}