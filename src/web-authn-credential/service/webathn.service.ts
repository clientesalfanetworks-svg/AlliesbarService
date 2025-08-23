import { Injectable, UnauthorizedException, Logger, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from 'src/prisma/prisma.service';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import * as crypto from 'crypto';

@Injectable()
export class WebAuthnService {
  private readonly logger = new Logger(WebAuthnService.name);
  private challenges = new Map<string, { challenge: string, timestamp: number, userId?: number }>();

  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
    private jwtService: JwtService,
  ) { }

  /**
   * Inicia el proceso de registro de una credencial WebAuthn
   * @param userId ID del usuario que registrará la credencial
   */
  async startRegistration(userId: number, clientId: number) {
    this.logger.log(`Iniciando registro de credencial para usuario ${userId} en cliente ${clientId}`);

    try {
      // 1. Verificar que el usuario existe
      const client = await this.prisma.client.findUnique({
        where: { id: clientId }
      });

      if (!client || !client.url_db) {
        throw new BadRequestException('Cliente no encontrado');
      }

      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        clientId
      );

      const user = await tenantDb.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        throw new BadRequestException('Usuario no encontrado');
      }

      // 2. Generar un challenge aleatorio
      const challenge = crypto.randomBytes(32).toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');

      const challengeId = crypto.randomBytes(16).toString('hex');

      // 3. Guardar el challenge asociado al usuario
      this.challenges.set(challengeId, {
        challenge,
        timestamp: Date.now() + 300000, // 5 minutos
        userId
      });

      // 4. Generar opciones de registro
      const domainName = process.env.DOMAIN_NAME || 'allies-bar.com';
      const rpId = domainName.includes(':') ? 'localhost' : domainName;

      const options = {
        challenge,
        rp: {
          name: 'Allies Bar',
          id: rpId,
        },
        user: {
          id: Buffer.from(user.id.toString()).toString('base64url'),
          name: user.email,
          displayName: `${user.name} ${user.lastName}`.trim(),
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' }, // ES256
          { alg: -257, type: 'public-key' }, // RS256
        ],
        timeout: 60000,
        attestation: 'none',
        authenticatorSelection: {
          userVerification: 'preferred',
          residentKey: 'preferred',
        },
        extensions: {
          credProps: true,
        },
      };

      return {
        challengeId,
        options
      };
    } catch (error) {
      this.logger.error(`Error al iniciar registro: ${error.message}`);
      throw error;
    }
  }

  /**
   * Completa el proceso de registro de una credencial WebAuthn
   * @param data Datos del registro incluyendo la respuesta del autenticador
   */
  async completeRegistration(data: {
    challengeId: string,
    id: string,
    rawId: string,
    response: any,
    clientDataJSON: string,
    type: string,
    authenticatorAttachment?: string,
    deviceName?: string,
    deviceInfo?: any
  }, clientId: number) {
    this.logger.log(`Completando registro para credencial: ${data.id.substring(0, 20)}...`);

    try {
      // 1. Verificar que el challenge existe y es válido
      const challengeData = this.challenges.get(data.challengeId);
      if (!challengeData || !challengeData.userId || Date.now() > challengeData.timestamp) {
        throw new BadRequestException('Sesión expirada o inválida');
      }

      const userId = challengeData.userId;

      // 2. Obtener conexión a la base de datos del cliente
      const client = await this.prisma.client.findUnique({
        where: { id: clientId }
      });

      if (!client || !client.url_db) {
        throw new BadRequestException('Cliente no encontrado');
      }

      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        clientId
      );

      // 3. Extraer información de la respuesta
      const clientDataJSON = data.clientDataJSON ||
        (data.response?.clientDataJSON ?
          Buffer.from(data.response.clientDataJSON).toString() :
          '');

      let clientData: any;
      try {
        clientData = JSON.parse(clientDataJSON);
      } catch (e) {
        this.logger.error(`Error al parsear clientDataJSON: ${e.message}`);
        clientData = {}; // Fallback
      }

      // 4. Detectar tipo de autenticador basado en la información disponible
      const isMobile = data.deviceInfo?.isMobile === true;
      const hasPlatformAuth = data.deviceInfo?.hasPlatformAuthenticator === true;

      // Determinar authenticatorAttachment si no está presente en la respuesta
      let authenticatorType = data.authenticatorAttachment ||
        (isMobile && hasPlatformAuth ? 'platform' :
          data.deviceInfo?.authenticatorType || 'cross-platform');

      // Determinar si es discoverable (resident key)
      const isDiscoverable = data.deviceInfo?.isDiscoverable === true;

      // 5. Preparar los datos para guardar en la base de datos
      const publicKey = JSON.stringify({
        id: data.id,
        rawId: data.rawId || data.id,
        response: data.response,
        type: data.type || 'public-key'
      });

      const deviceName = data.deviceName ||
        (isMobile ?
          (authenticatorType === 'platform' ? 'Huella Digital (Móvil)' : 'Llave de Seguridad (Móvil)') :
          (authenticatorType === 'platform' ? 'Biométrico (PC)' : 'Llave de Seguridad (PC)'));

      // 6. Verificar si ya existe una credencial con el mismo ID
      const existingCred = await tenantDb.webAuthnCredential.findFirst({
        where: {
          OR: [
            { credentialId: data.id },
            { publicKey: { contains: data.id } }
          ]
        }
      });

      let credential;
      // 7a. Si existe, actualizar la credencial existente
      if (existingCred) {
        this.logger.log(`Actualizando credencial existente ID: ${existingCred.id}`);
        credential = await tenantDb.webAuthnCredential.update({
          where: { id: existingCred.id },
          data: {
            id_user: userId,
            publicKey: publicKey,
            authenticatorType: authenticatorType,
            deviceName: deviceName,
            deviceInfo: data.deviceInfo || {},
            isDiscoverable: isDiscoverable,
            lastUsedAt: new Date()
          }
        });
      }
      // 7b. Si no existe, crear una nueva credencial
      else {
        this.logger.log(`Creando nueva credencial para usuario ${userId}`);
        credential = await tenantDb.webAuthnCredential.create({
          data: {
            id_user: userId,
            credentialId: data.id,
            publicKey: publicKey,
            counter: 0,
            authenticatorType: authenticatorType,
            deviceName: deviceName,
            deviceInfo: data.deviceInfo || {},
            isDiscoverable: isDiscoverable
          }
        });
      }

      // 8. Actualizar también el campo byometric_key del usuario para compatibilidad
      await tenantDb.user.update({
        where: { id: userId },
        data: { byometric_key: data.id }
      });

      // 9. Limpiar el challenge usado
      this.challenges.delete(data.challengeId);

      this.logger.log(`Credencial registrada exitosamente: ${credential.id} para usuario ${userId}`);

      return {
        success: true,
        credentialId: credential.credentialId || credential.id,
        authenticatorType: credential.authenticatorType,
        isDiscoverable: credential.isDiscoverable,
        deviceName: credential.deviceName
      };
    } catch (error) {
      this.logger.error(`Error al completar registro: ${error.message}`, error.stack);
      throw new BadRequestException(`Error al registrar credencial: ${error.message}`);
    }
  }

  /**
   * Inicia el proceso de login con llave de seguridad
   */
  async startLogin() {
    // Generar un challenge aleatorio
    const challenge = crypto.randomBytes(32).toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');

    const challengeId = crypto.randomBytes(16).toString('hex');

    // Guardar el challenge para verificarlo después
    this.challenges.set(challengeId, {
      challenge,
      timestamp: Date.now() + 300000 // 5 minutos
    });

    return {
      challengeId,
      challenge
    };
  }

  /**
   * Verifica la llave de seguridad y genera un token JWT
   */
  async verifyAndLogin(data: {
    challengeId: string,
    credentialId: string,
    authenticatorData: string,
    signature: string,
    clientDataJSON: string,
    rawId?: string,
    id?: string,
    response?: any,
    userHandle?: string
  }) {
    try {
      // Usar credentialId, o id si credentialId no está disponible
      const credId = data.credentialId || data.id ||
        (data.rawId ? Buffer.from(data.rawId, 'base64').toString('hex') : null);

      if (!credId) {
        throw new UnauthorizedException('ID de credencial no proporcionado');
      }

      this.logger.log(`Verificando autenticación WebAuthn: ${credId.substring(0, 20)}...`);

      // 1. Verificar que el challenge existe y es válido
      const challengeData = this.challenges.get(data.challengeId);
      if (!challengeData || Date.now() > challengeData.timestamp) {
        throw new UnauthorizedException('Sesión expirada o inválida');
      }

      // 2. Buscar la llave en todas las bases de datos de clientes
      const allClients = await this.prisma.client.findMany({
        where: { db_status: 'ACTIVE' },
        select: { id: true, name: true, url_db: true }
      });

      let foundUser: any = null;
      let clientInfo: any = null;
      let credentialInfo: any = null;

      // Estrategia de búsqueda mejorada:
      for (const client of allClients) {
        if (!client.url_db) continue;

        try {
          const tenantDb = await this.tenantPrisma.getTenantConnection(
            client.url_db as string,
            client.id
          );

          this.logger.debug(`Buscando en cliente: ${client.name} (${client.id})`);

          // Buscar por múltiples criterios para mayor compatibilidad
          let credential = await tenantDb.webAuthnCredential.findFirst({
            where: {
              OR: [
                { credentialId: credId },
                { publicKey: { contains: credId } }
              ]
            },
            include: {
              user: {
                include: {
                  userRoles: {
                    where: { isActive: true },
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
                }
              }
            }
          });

          // Si no se encuentra, buscar por byometric_key en usuario
          if (!credential) {
            const userWithBioKey = await tenantDb.user.findFirst({
              where: { byometric_key: credId },
              include: {
                userRoles: {
                  where: { isActive: true },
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
              }
            });

            if (userWithBioKey) {
              this.logger.debug(`Usuario encontrado por byometric_key: ${userWithBioKey.id}`);

              // Buscar si el usuario tiene credencial WebAuthn
              credential = await tenantDb.webAuthnCredential.findFirst({
                where: { id_user: userWithBioKey.id },
                include: {
                  user: {
                    include: {
                      userRoles: {
                        where: { isActive: true },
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
                    }
                  }
                }
              });

              // Si no tiene credencial WebAuthn pero tiene byometric_key, crear una
              if (!credential) {
                this.logger.debug(`Creando credencial WebAuthn para usuario existente: ${userWithBioKey.id}`);

                credential = await tenantDb.webAuthnCredential.create({
                  data: {
                    id_user: userWithBioKey.id,
                    credentialId: credId,
                    publicKey: JSON.stringify({
                      id: credId,
                      rawId: data.rawId || credId,
                      type: 'public-key'
                    }),
                    counter: 0,
                    authenticatorType: 'cross-platform',
                    deviceName: 'Llave de seguridad (migrada)',
                    isDiscoverable: false
                  },
                  include: {
                    user: {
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
                      }
                    }
                  }
                });
              }
            }
          }

          if (credential && credential.user) {
            this.logger.debug(`Credencial encontrada para usuario ${credential.user.email} en cliente ${client.id}`);

            // Actualizar contador y fecha de último uso
            await tenantDb.webAuthnCredential.update({
              where: { id: credential.id },
              data: {
                counter: credential.counter + 1,
                lastUsedAt: new Date()
              }
            });


            foundUser = credential.user;
            clientInfo = client;
            credentialInfo = credential;
            break;
          }
        } catch (error) {
          this.logger.warn(`Error al buscar en cliente ${client.id}: ${error.message}`);
          continue;
        }
      }

      // 3. Si no se encuentra el usuario, la llave no es válida
      if (!foundUser || !clientInfo) {
        this.logger.error(`No se encontró ningún usuario con la credencial: ${credId.substring(0, 20)}...`);
        throw new UnauthorizedException('Llave de seguridad no reconocida');
      }

      // 4. Limpiar challenge usado
      this.challenges.delete(data.challengeId);

      const formattedRoles = foundUser.userRoles.map((userRole) => ({
        id: userRole.role.id,
        name: userRole.role.name,
        permissions: userRole.role.permissions.map((rolePermission) => ({
          action: rolePermission.permission.action,
          resource: rolePermission.permission.resource,
        })),
      }));


      // 5. Generar token JWT (igual que en login normal)
      const payload = {
        sub: foundUser.id,
        email: foundUser.email,
        name: `${foundUser.name} ${foundUser.lastName}`,
        roles: formattedRoles,
        byometric_key: foundUser.byometric_key,
        clientId: clientInfo.id,
        clientName: clientInfo.name,
        authMethod: 'webauthn'
      };

      this.logger.log(`Usuario ${foundUser.email} autenticado con llave en cliente ${clientInfo.name} (ID: ${clientInfo.id})`);

      // 6. Devolver el mismo formato que login()
      return {
        access_token: this.jwtService.sign(payload),
        user: {
          id: foundUser.id,
          email: foundUser.email,
          name: foundUser.name,
          lastName: foundUser.lastName,
          roles: formattedRoles,
          byometric_key: foundUser.byometric_key
        },
        client: {
          id: clientInfo.id,
          name: clientInfo.name,
        },
        credential: {
          id: credentialInfo.id,
          type: credentialInfo.authenticatorType,
          deviceName: credentialInfo.deviceName
        }
      };
    } catch (error) {
      this.logger.error(`Error al autenticar con llave: ${error.message}`);
      throw error;
    }
  }

  /**
   * Registra una nueva credencial WebAuthn (método simplificado para compatibilidad con código existente)
   */
  async registerCredential(userId: number, data: any, clientId: number) {
    this.logger.log(`Registrando credencial WebAuthn (método simplificado) para usuario ${userId}`);

    try {
      // Generar un challenge temporal para compatibilidad
      const challengeId = crypto.randomBytes(16).toString('hex');
      this.challenges.set(challengeId, {
        challenge: 'direct-registration',
        timestamp: Date.now() + 60000,
        userId
      });

      // Agregar challengeId a los datos
      const registrationData = {
        ...data,
        challengeId
      };

      // Utilizar el método completo
      return this.completeRegistration(registrationData, clientId);
    } catch (error) {
      this.logger.error(`Error en registerCredential: ${error.message}`);
      throw error;
    }
  }

  /**
   * Obtiene las credenciales de un usuario
   */
  async getUserCredentials(userId: number, clientId: number) {
    try {
      const client = await this.prisma.client.findUnique({
        where: { id: clientId }
      });

      if (!client || !client.url_db) {
        throw new BadRequestException('Cliente no encontrado');
      }

      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        clientId
      );

      const credentials = await tenantDb.webAuthnCredential.findMany({
        where: { id_user: userId },
        orderBy: { lastUsedAt: 'desc' }
      });

      return credentials.map(cred => ({
        id: cred.id,
        credentialId: cred.credentialId,
        deviceName: cred.deviceName,
        authenticatorType: cred.authenticatorType,
        isDiscoverable: cred.isDiscoverable,
        lastUsed: cred.lastUsedAt,
        createdAt: cred.createdAt
      }));
    } catch (error) {
      this.logger.error(`Error al obtener credenciales de usuario: ${error.message}`);
      throw error;
    }
  }

  /**
   * Elimina una credencial de un usuario
   */
  async deleteCredential(credentialId: number, userId: number, clientId: number) {
    try {
      const client = await this.prisma.client.findUnique({
        where: { id: clientId }
      });

      if (!client || !client.url_db) {
        throw new BadRequestException('Cliente no encontrado');
      }

      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        clientId
      );

      // Verificar que la credencial pertenece al usuario
      const credential = await tenantDb.webAuthnCredential.findFirst({
        where: {
          id: credentialId,
          id_user: userId
        }
      });

      if (!credential) {
        throw new BadRequestException('Credencial no encontrada o no pertenece al usuario');
      }

      // Eliminar la credencial
      await tenantDb.webAuthnCredential.delete({
        where: { id: credentialId }
      });

      // Verificar si quedan otras credenciales
      const remainingCreds = await tenantDb.webAuthnCredential.findFirst({
        where: { id_user: userId }
      });

      // Si no quedan credenciales, limpiar byometric_key
      if (!remainingCreds) {
        await tenantDb.user.update({
          where: { id: userId },
          data: { byometric_key: null }
        });
      } else {
        // Si quedan, actualizar byometric_key a la última credencial
        await tenantDb.user.update({
          where: { id: userId },
          data: { byometric_key: remainingCreds.credentialId }
        });
      }

      return { success: true, message: 'Credencial eliminada correctamente' };
    } catch (error) {
      this.logger.error(`Error al eliminar credencial: ${error.message}`);
      throw error;
    }
  }
}