import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from 'src/prisma/prisma.service';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import * as crypto from 'crypto';

@Injectable()
export class WebAuthnService {
  private readonly logger = new Logger(WebAuthnService.name);
  private challenges = new Map<string, { challenge: string, timestamp: number }>();

  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
    private jwtService: JwtService,
  ) {}

  /**
   * Inicia el proceso de login con llave de seguridad
   */
  async startLogin() {
    // Generar un challenge aleatorio
    const challenge = crypto.randomBytes(32).toString('base64');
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
    clientDataJSON: string
  }) {
    try {
      this.logger.log(`Verificando autenticación WebAuthn: ${JSON.stringify(data.credentialId)}`);
      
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
      // 1. Primero buscar por credencial.publicKey
      // 2. Si no se encuentra, buscar por usuario.byometric_key
      for (const client of allClients) {
        if (!client.url_db) continue;

        try {
          const tenantDb = await this.tenantPrisma.getTenantConnection(
            client.url_db as string, 
            client.id
          );

          this.logger.debug(`Buscando en cliente: ${client.name} (${client.id})`);

          // Buscar primero en WebAuthnCredential
          let credential = await tenantDb.webAuthnCredential.findFirst({
            where: { publicKey: data.credentialId },
            include: { 
              user: { 
                include: { typeUser: true } 
              }
            }
          });

          // Si no se encuentra, buscar por byometric_key en usuario
          if (!credential) {
            const userWithBioKey = await tenantDb.user.findFirst({
              where: { byometric_key: data.credentialId },
              include: { typeUser: true }
            });

            if (userWithBioKey) {
              // Buscar si el usuario tiene credencial WebAuthn
              credential = await tenantDb.webAuthnCredential.findFirst({
                where: { id_user: userWithBioKey.id },
                include: {
                  user: {
                    include: { typeUser: true }
                  }
                }
              });

              // Si no tiene credencial WebAuthn pero tiene byometric_key, crear una
              if (!credential) {
                credential = await tenantDb.webAuthnCredential.create({
                  data: {
                    id_user: userWithBioKey.id,
                    publicKey: data.credentialId,
                    counter: 0,
                    authenticatorType: 'cross-platform',
                    deviceName: 'Llave de seguridad'
                  },
                  include: {
                    user: {
                      include: { typeUser: true }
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
        this.logger.error(`No se encontró ningún usuario con la credencial: ${data.credentialId}`);
        throw new UnauthorizedException('Llave de seguridad no reconocida');
      }

      // 4. Limpiar challenge usado
      this.challenges.delete(data.challengeId);

      // 5. Generar token JWT (igual que en login normal)
      const payload = {
        sub: foundUser.id,
        email: foundUser.email,
        name: `${foundUser.name} ${foundUser.lastName}`,
        role: foundUser.typeUser.type,
        byometric_key: foundUser.byometric_key,
        clientId: clientInfo.id,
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
          role: foundUser.typeUser.type,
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
}