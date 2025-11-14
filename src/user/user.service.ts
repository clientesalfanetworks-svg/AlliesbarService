import { Injectable, Logger, NotFoundException, ConflictException } from '@nestjs/common';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import * as bcrypt from 'bcrypt';
import { UpdateUserDto } from './dto/update-user.dto';
import { WebAuthnCredentialService } from 'src/web-authn-credential/web-authn-credential.service';
import { info } from 'console';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
    private webAuthnCredentialService: WebAuthnCredentialService // Inyectar el servicio

  ) { }

  /**
   * Crea un nuevo usuario en la base de datos del cliente
   */
  async create(createUserDto: CreateUserDto, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      let hashedPassword;
      if (createUserDto.password) {
        hashedPassword = await bcrypt.hash(createUserDto.password, 10);
      }

      // Verificar que todos los roles existen
      const roles = await tenantDb.role.findMany({
        where: {
          id: { in: createUserDto.id_roles }
        }
      });

      if (roles.length !== createUserDto.id_roles.length) {
        const foundIds = roles.map(r => r.id);
        const notFoundIds = createUserDto.id_roles.filter(id => !foundIds.includes(id));
        throw new NotFoundException(`Roles not found with IDs: ${notFoundIds.join(', ')}`);
      }

      const newUser = await tenantDb.user.create({
        data: {
          name: createUserDto.name,
          lastName: createUserDto.lastName,
          email: createUserDto.email,
          post: createUserDto.post,
          status: createUserDto.status as any,
          employe_number: createUserDto.employe_number,
          whatsapp: createUserDto.whatsapp,
          byometric_key: createUserDto.byometric_key,
          address: createUserDto.address || 'Sin dirección',
          blood_type: createUserDto.blood_type || 'No especificado',
          emergency_number: createUserDto.emergency_number || 'No especificado',
          password: hashedPassword,
          client_id: clientId,
          userRoles: {
            create: createUserDto.id_roles.map(roleId => ({
              roleId,
              assignedBy: 1,
              assignedAt: new Date(),
              isActive: true
            }))
          }
        },
        include: {
          userRoles: {
            include: { role: true }
          }
        }
      });

      this.logger.log(`Usuario creado en cliente ${clientId}: ${newUser.email}`);
      return newUser;
    } catch (error) {
      this.logger.error(`Error al crear usuario: ${error.message}`);
      // Mejor verificación de errores de Prisma
      if (error.code === 'P2002') {
        // Verificar la restricción específica usando una cadena
        const target = typeof error.meta?.target === 'string'
          ? error.meta.target
          : Array.isArray(error.meta?.target)
            ? error.meta.target.join(',')
            : 'campo desconocido';

        // Verificar si es restricción de email
        if (target.includes('email')) {
          return {
            message: 'Already exist user with same email',
            status: 409,
          };
        }

        // Para otros campos duplicados
        let fieldName = 'campo desconocido';

        if (target.includes('_')) {
          const parts = target.split('_');
          if (parts.length > 1) {
            fieldName = parts[1]; // Tomar la parte después del primer underscore
          }
        }

        return {
          message: `Already exist user with same  ${fieldName}`,
          status: 409,
        };
      }

      // Para cualquier otro tipo de error, devolver un mensaje genérico
      return {
        message: `Error al crear el usuario: ${error.message}`,
        status: 500,
      };
      throw error;
    }
  }

  //obtener un usuario por ID
  async findOne(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const infoClient = await this.prisma.client.findUnique({
        where: { id: clientId },
      });

      if (!infoClient) {
        throw new NotFoundException(`Client with ID ${clientId} not found`);
      }

      const user = await tenantDb.user.findUnique({
        where: { id },
        include: {
          WebAuthnCredential: true, // Incluir credenciales biométricas
        },
      });
      if (!user) {
        return { message: `Usuario con ID ${id} no encontrado`, status: 404 };
      }

      const extracInfoClient = {
        method_payment: infoClient.method_payment,
        date_payment: infoClient.date_payment,
        validity_date: infoClient.validity_date,
        validity_time: infoClient.validity_time,
      }

      return { ...user, client: extracInfoClient };
    } catch (error) {
      this.logger.error(`Error al obtener usuario por ID: ${error.message}`);
      throw error;
    }
  }

  /**
   * Obtiene todos los usuarios de la base de datos del cliente
   */
  async findAll(clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      return tenantDb.user.findMany({
        include: {
          WebAuthnCredential: true, // Incluir credenciales biométricas
          userRoles: {
            select: { role: {
              select: {
                id: true,
                name: true,
              }
            } }
          }
        },
      });
    } catch (error) {
      this.logger.error(`Error al obtener usuarios: ${error.message}`);
      throw error;
    }
  }
  /**
   * Actualiza parcialmente un usuario en la base de datos del cliente
   * incluyendo sus credenciales biométricas si se proporcionan
   */
  async update(id: number, updateUserDto: UpdateUserDto, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const updateData: any = {};

      // Extraer campos especiales del DTO
      const { webAuthnCredential, id_roles, ...userData } = updateUserDto;

      // Procesar campos básicos
      for (const [key, value] of Object.entries(userData)) {
        if (value !== undefined) {
          if (key === 'password') {
            updateData[key] = await bcrypt.hash(value as string, 10);
          } else {
            updateData[key] = value;
          }
        }
      }

      // Si se proporcionan id_roles, manejar la actualización
      if (id_roles !== undefined && id_roles.length > 0) {
        // Verificar que todos los roles existen
        const roles = await tenantDb.role.findMany({
          where: {
            id: { in: id_roles },
            isActive: true // Solo roles activos
          }
        });

        if (roles.length !== id_roles.length) {
          const foundIds = roles.map(r => r.id);
          const notFoundIds = id_roles.filter(id => !foundIds.includes(id));
          
          // Usar ConflictException en lugar de NotFoundException
          throw new ConflictException(
            `The following roles do not exist or are inactive: ${notFoundIds.join(', ')}`
          );
        }

        // Eliminar todas las asignaciones anteriores de roles
        await tenantDb.userRole.deleteMany({
          where: { userId: id }
        });

        // Crear las nuevas asignaciones de roles
        updateData.userRoles = {
          create: id_roles.map(roleId => ({
            roleId,
            assignedBy: 1,
            assignedAt: new Date(),
            isActive: true
          }))
        };
      }

      // Actualizar el usuario
      const updatedUser = await tenantDb.user.update({
        where: { id },
        data: updateData,
        include: {
          userRoles: {
            where: { isActive: true },
            include: { 
              role: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                  scope: true
                }
              }
            }
          }
        }
      });

      // Manejo de credenciales WebAuthn (igual que antes)
      if (webAuthnCredential && updateUserDto.byometric_key) {
        const existingCredentials = await tenantDb.webAuthnCredential.findMany({
          where: { id_user: id }
        });

        if (existingCredentials && existingCredentials.length > 0) {
          await this.webAuthnCredentialService.update(
            existingCredentials[0].id,
            {
              ...webAuthnCredential,
              publicKey: updateUserDto.byometric_key
            },
            clientId
          );
        } else {
          await this.webAuthnCredentialService.create(
            {
              id_user: id,
              publicKey: updateUserDto.byometric_key,
              counter: webAuthnCredential.counter || 0,
              authenticatorType: webAuthnCredential.authenticatorType || 'platform',
              deviceName: webAuthnCredential.deviceName || 'Default Device'
            },
            clientId
          );
        }
      }

      this.logger.log(`Usuario ${id} actualizado en cliente ${clientId}. Roles asignados: ${id_roles?.join(', ') || 'sin cambios'}`);
      return updatedUser;
    } catch (error) {
      this.logger.error(`Error al actualizar usuario: ${error.message}`);

      // Manejo específico para ConflictException
      if (error instanceof ConflictException) {
        throw error; // Re-lanzar para que NestJS lo maneje correctamente
      }

      // Manejo específico para errores de Prisma
      if (error.code === 'P2025') {
        throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
      }

      if (error.code === 'P2002') {
        const target = typeof error.meta?.target === 'string'
          ? error.meta.target
          : Array.isArray(error.meta?.target)
            ? error.meta.target.join(',')
            : 'campo desconocido';

        throw new ConflictException(
          `Ya existe un usuario con el mismo ${target.replace('User_', '').replace('_key', '')}`
        );
      }

      // Para cualquier otro error
      throw new ConflictException(`Error al actualizar el usuario: ${error.message}`);
    }
  }


  async delete(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const existingUser = await tenantDb.user.findUnique({
        where: { id },
      });

      if (!existingUser) {
        return { message: `Usuario con ID ${id} no encontrado`, status: 404 };
      }

      // 4. Eliminar el usuario
      await tenantDb.user.delete({
        where: { id },
      });

      this.logger.log(`Usuario con ID ${id} eliminado en cliente ${clientId}`);
      return { message: 'Usuario eliminado correctamente', id };
    } catch (error) {
      this.logger.error(`Error al eliminar usuario: ${error.message}`);
      throw error;
    }
  }

  async changeStatus(id: number,  clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const existingUser = await tenantDb.user.findUnique({
        where: { id },
      });
      if (!existingUser) {
        return { message: `Usuario con ID ${id} no encontrado`, status: 404 };
      }

      const updatedUser = await tenantDb.user.update({
        where: { id },
        data: { status: existingUser.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'},
      });
      this.logger.log(`Estado del usuario con ID ${id} cambiado a ${updatedUser.status} en cliente ${clientId}`);
      return updatedUser;
    } catch (error) {
      this.logger.error(`Error al cambiar estado del usuario: ${error.message}`);
      return {
        message: `Error al cambiar el estado del usuario: ${error.message}`,
        status: 500,
      };
    } 
  }
}