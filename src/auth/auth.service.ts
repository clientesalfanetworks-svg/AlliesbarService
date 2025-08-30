import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { LoginDto, LoginSuperDto } from './dto/create-auth.dto';
import * as bcrypt from 'bcrypt';
import { SuperUserService } from 'src/super-user/super-user.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
    private jwtService: JwtService,
    private superUserService: SuperUserService,
  ) { }

  /**
   * Autenticación de usuario en la base de datos del cliente
   */
  async login(loginDto: LoginDto) {
    try {
      // 1. Buscar el usuario por email directamente para determinar el cliente
      // Primero necesitamos buscar en todas las bases de datos de clientes
      const allClients = await this.prisma.client.findMany({
        where: {
          db_status: 'ACTIVE',
        },
        select: {
          id: true,
          name: true,
          url_db: true,
        },
      });

      let foundUser: any = null;
      let clientInfo: any = null;

      // Buscar el usuario en cada base de datos de cliente
      for (const client of allClients) {
        if (!client.url_db) continue;

        try {
          const tenantDb = await this.tenantPrisma.getTenantConnection(
            client.url_db as string,
            client.id,
          );

          // Buscar usuario por email
          const user = await tenantDb.user.findUnique({
            where: { email: loginDto.email },
            include: {
              userRoles: {
                select: {
                  role: {
                    select: {
                      id: true,
                      name: true,
                      permissions: {
                        select: {
                          permission: {
                            select: {
                              action: true,
                              resource: true,
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          });

          // Verificar estado del cliente antes de permitir login
          const clientData = await this.prisma.client.findUnique({
            where: { id: client.id },
            select: { statusClient: true }
          });

          if (
            user &&
            'password' in user &&
            (await bcrypt.compare(loginDto.password, user.password as string)) &&
            clientData?.statusClient === 'ACTIVE' // Solo si el cliente está activo
          ) {
            foundUser = user;
            clientInfo = client;
            break;
          }
        } catch (err) {
          this.logger.warn(
            `Error buscando usuario en cliente ${client.id}: ${err.message}`,
          );
          continue;
        }
      }

      if (!foundUser || !clientInfo) {
        throw new UnauthorizedException('Credenciales inválidas o cliente inactivo');
      }

      // Formatear roles de manera compacta
      const formattedRoles = foundUser.userRoles.map((userRole) => ({
        id: userRole.role.id,
        name: userRole.role.name,
        permissions: userRole.role.permissions.map((rolePermission) => ({
          action: rolePermission.permission.action,
          resource: rolePermission.permission.resource,
        })),
      }));

      // 5. Generar token JWT
      const payload = {
        sub: foundUser.id,
        email: foundUser.email,
        name: `${foundUser.name} ${foundUser.lastName}`,
        byometric_key: foundUser.byometric_key, // Incluimos la llave biométrica si existe
        role: foundUser.userRoles,
        clientId: clientInfo.id,
        clientName: clientInfo.name,
        roles: formattedRoles,
        isSuperAdmin: false,
      };

      this.logger.log(
        `Usuario ${foundUser.email} autenticado en cliente ${clientInfo.name}`,
      );

      return {
        access_token: this.jwtService.sign(payload),
        user: {
          id: foundUser.id,
          email: foundUser.email,
          name: foundUser.name,
          lastName: foundUser.lastName,
          roles: formattedRoles,
        },
        client: {
          id: clientInfo.id,
          name: clientInfo.name,
        },
      };
    } catch (error) {
      this.logger.error(`Error de autenticación: ${error.message}`);
      throw error;
    }
  }
  /**
   * Autenticación para super usuarios (administradores del sistema)
   */
  async loginSuper(loginSuperDto: LoginSuperDto) {
    try {
      // Validar credenciales usando el servicio de super usuarios
      const superUser = await this.superUserService.validateSuperUser(
        loginSuperDto.email,
        loginSuperDto.password,
      );

      if (!superUser) {
        throw new UnauthorizedException('Credenciales inválidas');
      }

      // Generar token JWT
      const payload = {
        sub: superUser.id,
        email: superUser.email_personal,
        name: superUser.name,
        isSuperAdmin: true,
      };

      return {
        access_token: this.jwtService.sign(payload),
        user: {
          id: superUser.id,
          email: superUser.email_personal,
          name: superUser.name,
          role: 'SUPER_ADMIN',
        },
      };
    } catch (error) {
      this.logger.error(
        `Error de autenticación de super usuario: ${error.message}`,
      );
      throw error;
    }
  }
}
