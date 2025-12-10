import { Injectable, UnauthorizedException, Logger, ConflictException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { LoginDto, LoginSuperDto } from './dto/create-auth.dto';
import * as bcrypt from 'bcrypt';
import { SuperUserService } from 'src/super-user/super-user.service';
import { randomInt } from 'crypto';
import { MailService } from 'src/mail/mail.service';
import { ValidOtpDto } from './dto/valid-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SubscriptionCancelledException } from '../common/exceptions/subscription-cancelled.exception';
import { StatusSubscription } from '@prisma/client';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
    private jwtService: JwtService,
    private superUserService: SuperUserService,
    private mailService: MailService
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
          logo: true,
          url_db: true,
          plan_type: true,
        },
      });

      let foundUser: any = null;
      let clientInfo: any = null;
      let clientData: any = null; // Para guardar el status_subscription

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


          if (user) {
            if (user.status !== 'ACTIVE') {
              throw new UnauthorizedException('User is not active');
            }

            // Verificar estado del cliente antes de permitir login
            const clientDataTemp = await this.prisma.client.findUnique({
              where: { id: client.id },
              select: { 
                statusClient: true,
                status_subscription: true,
                subscription_end_date: true,
              }
            });

            // Verificar si la contraseña es correcta
            const isPasswordValid = user && 
              'password' in user && 
              (await bcrypt.compare(loginDto.password, user.password as string));

            if (!isPasswordValid) {
              continue; // Contraseña incorrecta, continuar buscando
            }

            // Verificar si la suscripción está cancelada Y ya expiró
            if (clientDataTemp?.status_subscription === StatusSubscription.CANCELLED) {
              const now = new Date();
              now.setHours(0, 0, 0, 0); // Resetear horas para comparar solo fechas
              
              const endDate = clientDataTemp.subscription_end_date ? new Date(clientDataTemp.subscription_end_date) : null;
              if (endDate) {
                endDate.setHours(0, 0, 0, 0); // Resetear horas
              }
              
              // Si ya pasó la fecha de finalización, bloquear acceso
              if (!endDate || now > endDate) {
                throw new SubscriptionCancelledException(
                  client.id,
                  'Your subscription has been cancelled. Please reactivate your plan to continue.',
                  client.plan_type || null ,
                );
              }
              // Si aún no expira, permitir acceso (continuar con el flujo normal)
              this.logger.log(`Client ${client.id} has cancelled subscription but still has access until ${endDate.toISOString().split('T')[0]}`);
            }

            // Verificar si el cliente está activo
            if (clientDataTemp?.statusClient === 'ACTIVE') {
              foundUser = user;
              clientInfo = client;
              clientData = clientDataTemp; // Guardar para usar en el payload
              break;
            }
          }
        } catch (err) {
          // Re-lanzar excepciones de suscripción cancelada sin capturarlas
          if (err instanceof SubscriptionCancelledException) {
            throw err;
          }
          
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
        clientLogo: clientInfo.logo,
        statusSubscription: clientData?.status_subscription || null, // Agregar status de suscripción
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
          logo: clientInfo.logo,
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

  /**
  * Solicitar OTP para reset de contraseña (super o cliente)
  */
  async requestPasswordReset(email: string) {
    try {
      const OTP_TTL_MIN = parseInt(process.env.OTP_EXPIRY_TIME ?? '5', 10);
      const RATE_WINDOW_MIN = 15; // ventana de rate limit (minutos)
      const RATE_MAX = 5; // máximo solicitudes en la ventana


      // 1) Intentar super user (base principal)
      const superUser = await this.prisma.super.findUnique({ where: { email_personal: email } });
      if (superUser) {
        // controlar rate limit
        const now = new Date();
        if (superUser.last_otp_request_at && superUser.otp_request_count >= RATE_MAX) {
          const windowStart = this.addMinutes(superUser.last_otp_request_at, RATE_WINDOW_MIN);
          if (this.isAfter(windowStart, now)) {
            throw new ConflictException(`Too many OTP requests. Try again later.`);
          } else {
            // reset counter
            await this.prisma.super.update({
              where: { id: superUser.id },
              data: { otp_request_count: 0 },
            });
          }
        }

        const otp = String(Math.floor(Math.random() * 900000) + 100000);
        const expires = this.addMinutes(new Date(), OTP_TTL_MIN);

        await this.prisma.super.update({
          where: { id: superUser.id },
          data: {
            password_reset_otp: otp,
            password_reset_expires: expires,
            otp_request_count: { increment: 1 },
            last_otp_request_at: new Date(),
          } as any,
        });

        await this.mailService.sendUserConfirmation(Number(otp), email, superUser.name);
        return { message: 'OTP sent' };
      }

      // 2) Buscar en clientes (tenant DBs)
      const allClients = await this.prisma.client.findMany({ where: { db_status: 'ACTIVE' }, select: { id: true, url_db: true } });
      for (const client of allClients) {
        if (!client.url_db) continue;
        try {
          const tenantDb = await this.tenantPrisma.getTenantConnection(client.url_db as string, client.id);
          const user = await tenantDb.user.findUnique({ where: { email } });
          if (!user) continue;

          // rate limit (tenant)
          const now = new Date();
          if (user.last_otp_request_at && user.otp_request_count >= RATE_MAX) {
            const windowStart = this.addMinutes(user.last_otp_request_at, RATE_WINDOW_MIN);
            if (this.isAfter(windowStart, now)) {
              throw new ConflictException(`Too many OTP requests. Try again later.`);
            } else {
              await tenantDb.user.update({ where: { id: user.id }, data: { otp_request_count: 0 } });
            }
          }

          const otp = String(Math.floor(Math.random() * 900000) + 100000);
          const expires = this.addMinutes(new Date(), OTP_TTL_MIN);

          await tenantDb.user.update({
            where: { id: user.id },
            data: {
              password_reset_otp: otp,
              password_reset_expires: expires,
              otp_request_count: { increment: 1 },
              last_otp_request_at: new Date(),
            } as any,
          });

          await this.mailService.sendUserConfirmation(Number(otp), email, user.name);
          return { message: 'OTP sent' };
        } catch (err) {
          this.logger.warn(`Tenant ${client.id} check failed: ${err.message}`);
          continue;
        }
      }

      throw new NotFoundException('Email not found');
    } catch (error) {
      this.logger.error(`Error requesting password reset: ${error.message}`);
      throw error;
    }
  }

  /**
   * Verifica OTP y resetea contraseña
   */
  async resetPasswordWithOtp(data: ResetPasswordDto) {
    const { email, otp, newPassword } = data;
    // 1) Super user
    const superUser = await this.prisma.super.findUnique({ where: { email_personal: email } });
    if (superUser) {
      if (!superUser.password_reset_otp || !superUser.password_reset_expires) throw new Error('No OTP requested');
      if (superUser.password_reset_otp !== otp) throw new Error('Invalid OTP');
      if (this.isAfter(new Date(), new Date(superUser.password_reset_expires))) throw new Error('OTP expired');

      const hashed = await bcrypt.hash(newPassword, 10);
      await this.prisma.super.update({
        where: { id: superUser.id },
        data: {
          password: hashed,
          password_reset_otp: null,
          password_reset_expires: null,
          otp_request_count: 0,
          last_otp_request_at: null,
        } as any,
      });
      return { message: 'Password updated' };
    }

    // 2) Tenant users
    const allClients = await this.prisma.client.findMany({ where: { db_status: 'ACTIVE' }, select: { id: true, url_db: true } });
    for (const client of allClients) {
      if (!client.url_db) continue;
      try {
        const tenantDb = await this.tenantPrisma.getTenantConnection(client.url_db as string, client.id);
        const user = await tenantDb.user.findUnique({ where: { email } });
        if (!user) continue;

        if (!user.password_reset_otp || !user.password_reset_expires) throw new Error('No OTP requested');
        if (user.password_reset_otp !== otp) throw new Error('Invalid OTP');
        if (this.isAfter(new Date(), new Date(user.password_reset_expires))) throw new Error('OTP expired');

        const hashed = await bcrypt.hash(newPassword, 10);
        await tenantDb.user.update({
          where: { id: user.id },
          data: {
            password: hashed,
            password_reset_otp: null,
            password_reset_expires: null,
            otp_request_count: 0,
            last_otp_request_at: null,
          } as any,
        });
        return { message: 'Password updated' };
      } catch (err) {
        this.logger.warn(`Tenant ${client.id} reset failed: ${err.message}`);
        continue;
      }
    }

    throw new UnauthorizedException('Email not found');
  }

  /**
   * Valida OTP sin resetear contraseña (para UI)
   */
  async validateOtp(data: ValidOtpDto) {
    const { email, otp } = data;
    // 1) Super user
    const superUser = await this.prisma.super.findUnique({ where: { email_personal: email } });
    if (superUser) {
      if (!superUser.password_reset_otp || !superUser.password_reset_expires) throw new Error('No OTP requested');
      if (superUser.password_reset_otp !== otp) throw new Error('Invalid OTP');
      if (this.isAfter(new Date(), new Date(superUser.password_reset_expires))) throw new Error('OTP expired');
      return { message: 'OTP valid' };
    }

    // 2) Tenant users
    const allClients = await this.prisma.client.findMany({ where: { db_status: 'ACTIVE' }, select: { id: true, url_db: true } });
    for (const client of allClients) {
      if (!client.url_db) continue;
      try {
        const tenantDb = await this.tenantPrisma.getTenantConnection(client.url_db as string, client.id);
        const user = await tenantDb.user.findUnique({ where: { email } });
        if (!user) continue;
        if (!user.password_reset_otp || !user.password_reset_expires) throw new Error('No OTP requested');
        if (user.password_reset_otp !== otp) throw new Error('Invalid OTP');
        if (this.isAfter(new Date(), new Date(user.password_reset_expires))) throw new Error('OTP expired');
        return { message: 'OTP valid' };
      } catch (err) {
        this.logger.warn(`Tenant ${client.id} OTP validate failed: ${err.message}`);
        continue;
      }
    }
    throw new UnauthorizedException('Email not found');
  }

  private addMinutes(date: Date, minutes: number): Date {
    return new Date(date.getTime() + minutes * 60000);
  }

  private isAfter(date1: Date, date2: Date): boolean {
    return date1.getTime() > date2.getTime();
  }
}
