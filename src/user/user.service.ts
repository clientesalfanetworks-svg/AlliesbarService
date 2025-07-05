import { Injectable, Logger } from '@nestjs/common';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import * as bcrypt from 'bcrypt';
import { UpdateUserDto } from './dto/update-user.dto';
import { WebAuthnCredentialService } from 'src/web-authn-credential/web-authn-credential.service';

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
      // 1. Obtener información del cliente
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        select: { url_db: true },
      });

      if (!client) {
        return { message: `Cliente con ID ${clientId} no encontrado`, status: 404 };
      }

      // 2. Conectar a la base de datos del cliente
      if (!client.url_db) {
        return { message: `El cliente con ID ${clientId} no tiene una URL de base de datos válida`, status: 404 };
      }
      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        clientId,
      );

      let hashedPassword;
      if (createUserDto.password) {
        hashedPassword = await bcrypt.hash(createUserDto.password, 10);
      }

      // 3. Crear el usuario en la BD del cliente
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
          id_type_user: parseInt(createUserDto.id_type_user),
          password: hashedPassword,
          client_id: clientId,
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
            message: 'Ya existe un usuario con el mismo email',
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
          message: `Ya existe un usuario con el mismo ${fieldName}`,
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
      // 1. Obtener información del cliente
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        select: { url_db: true },
      });
      if (!client) {
        return { message: `Cliente con ID ${clientId} no encontrado`, status: 404 };
      }
      // 2. Conectar a la base de datos del cliente
      if (!client.url_db) {
        return { message: `El cliente con ID ${clientId} no tiene una URL de base de datos válida`, status: 404 };
      }
      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        clientId,
      );

      // 3. Buscar el usuario por ID
      const user = await tenantDb.user.findUnique({
        where: { id },
        include: {
          WebAuthnCredential: true, // Incluir credenciales biométricas
          typeUser: true, // Incluir el tipo de usuario
        },
      });
      if (!user) {
        return { message: `Usuario con ID ${id} no encontrado`, status: 404 };
      }
      return user;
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
      // 1. Obtener información del cliente
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        select: { url_db: true },
      });

      if (!client) {
        return { message: `Cliente con ID ${clientId} no encontrado`, status: 404 };
      }

      // 2. Conectar a la base de datos del cliente
      if (!client.url_db) {
        return { message: `El cliente con ID ${clientId} no tiene una URL de base de datos válida`, status: 404 };
      }
      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        clientId,
      );

      // 3. Obtener todos los usuarios
      return tenantDb.user.findMany({
        include: {
          WebAuthnCredential: true, // Incluir credenciales biométricas
          typeUser: true,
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
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        select: { url_db: true },
      });

      if (!client) {
        return { message: `Cliente con ID ${clientId} no encontrado`, status: 404 };
      }

      // 2. Conectar a la base de datos del cliente
      if (!client.url_db) {
        return { message: `El cliente con ID ${clientId} no tiene una URL de base de datos válida`, status: 404 };
      }
      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        clientId,
      );

      // Preparar datos para actualización (solo incluir campos proporcionados)
      const updateData: any = {};

      // Extraer webAuthnCredential del DTO para manejo separado
      const { webAuthnCredential, ...userData } = updateUserDto;

      // Procesar solo los campos que existen en el DTO
      for (const [key, value] of Object.entries(userData)) {
        if (value !== undefined) {
          // Manejar campo id_type_user específicamente
          if (key === 'id_type_user') {
            updateData[key] = parseInt(value);
          } else if (key === 'password') {
            // Hash de la contraseña si se proporciona
            updateData[key] = await bcrypt.hash(value, 10);
          } else {
            updateData[key] = value;
          }
        }
      }

      // 3. Actualizar el usuario con solo los campos proporcionados
      const updatedUser = await tenantDb.user.update({
        where: { id },
        data: updateData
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
      // 1. Obtener información del cliente
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        select: { url_db: true },
      });

      if (!client) {
        return { message: `Cliente con ID ${clientId} no encontrado`, status: 404 };
      }

      // 2. Conectar a la base de datos del cliente
      if (!client.url_db) {
        return { message: `El cliente con ID ${clientId} no tiene una URL de base de datos válida`, status: 404 };
      }
      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        clientId,
      );

      // 3. Verificar si el usuario existe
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
}