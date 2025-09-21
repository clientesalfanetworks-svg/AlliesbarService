import { Injectable, Logger, NotFoundException } from '@nestjs/common';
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

      const roleExist = await tenantDb.role.findFirst({
        where: {
          id: createUserDto.id_role
        }
      })

      if (!roleExist) {
        throw new NotFoundException(`Not found role with ID: ${createUserDto.id_role}`)
      }

      const newUser = await tenantDb.user.create({
        data: {
          name: createUserDto.name,
          lastName: createUserDto.lastName,
          email: createUserDto.email,
          post: createUserDto.post,
          status: createUserDto.status as any,  // 'ACTIVE' | 'SUSPENDED'
          employe_number: createUserDto.employe_number,
          whatsapp: createUserDto.whatsapp,
          byometric_key: createUserDto.byometric_key,
          address: createUserDto.address || 'Sin dirección',
          blood_type: createUserDto.blood_type || 'No especificado',
          emergency_number: createUserDto.emergency_number || 'No especificado',
          password: hashedPassword,
          client_id: clientId,
          userRoles: {
            create: {
              roleId: createUserDto.id_role,
              assignedBy: 1, // System user o el ID del usuario que asigna
              assignedAt: new Date(),
              isActive: true
            }
          }
        },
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
      // 1. Obtener información del cliente
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      // Preparar datos para actualización (solo incluir campos proporcionados)
      const updateData: any = {};

      // Extraer webAuthnCredential del DTO para manejo separado
      const { webAuthnCredential, id_role, ...userData } = updateUserDto;

      // Procesar solo los campos que existen en el DTO (excepto id_role que se maneja por separado)
      for (const [key, value] of Object.entries(userData)) {
        if (value !== undefined) {
          if (key === 'password') {
            // Hash de la contraseña si se proporciona
            updateData[key] = await bcrypt.hash(value as string, 10);
          } else {
            updateData[key] = value;
          }
        }
      }

      // 2. Si se proporciona id_role, manejar la actualización de roles
        if (id_role !== undefined) {
        // Verificar que el rol existe
        const roleExists = await tenantDb.role.findFirst({
          where: { id: id_role }
        });

        if (!roleExists) {
          throw new NotFoundException(`Not found role with ID: ${id_role}`);
        }

        // Eliminar todas las asignaciones anteriores de roles para este usuario
        await tenantDb.userRole.deleteMany({
          where: { userId: id }
        });

        // Crear la nueva asignación de rol
        updateData.userRoles = {
          create: {
            roleId: id_role,
            assignedBy: 1, // System user o el ID del usuario que asigna
            assignedAt: new Date(),
            isActive: true
          }
        };
      }

      // 3. Actualizar el usuario con solo los campos proporcionados
      const updatedUser = await tenantDb.user.update({
        where: { id },
        data: updateData,
        include: {
          userRoles: {
            where: { isActive: true },
            include: { role: true }
          }
        }
      });

      // 4. Si se proporcionan datos biométricos, actualizar/crear la credencial WebAuthn
      if (webAuthnCredential && updateUserDto.byometric_key) {
        // Buscar si ya existe una credencial para este usuario
        const existingCredentials = await tenantDb.webAuthnCredential.findMany({
          where: { id_user: id }
        });

        if (existingCredentials && existingCredentials.length > 0) {
          // Actualizar la credencial existente
          await this.webAuthnCredentialService.update(
            existingCredentials[0].id,
            {
              ...webAuthnCredential,
              // Aseguramos consistencia entre byometric_key y la credencial
              publicKey: updateUserDto.byometric_key
            },
            clientId
          );

          this.logger.log(`Credencial WebAuthn actualizada para usuario ${id} en cliente ${clientId}`);
        } else {
          // Crear nueva credencial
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

          this.logger.log(`Nueva credencial WebAuthn creada para usuario ${id} en cliente ${clientId}`);
        }
      }

      this.logger.log(`Usuario ${id} actualizado en cliente ${clientId}`);
      return updatedUser;
    } catch (error) {
      this.logger.error(`Error al actualizar usuario: ${error.message}`);

      // Manejo específico para errores comunes
      if (error.code === 'P2025') {
        return { message: `Usuario con ID ${id} no encontrado`, status: 404 };
      }

      return {
        message: `Error al actualizar el usuario: ${error.message}`,
        status: 500
      };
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