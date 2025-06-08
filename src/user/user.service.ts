import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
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
        throw new NotFoundException(`Cliente con ID ${clientId} no encontrado`);
      }

      // 2. Conectar a la base de datos del cliente
      if (!client.url_db) {
        throw new NotFoundException(`El cliente con ID ${clientId} no tiene una URL de base de datos válida`);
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
          byometric_key: createUserDto.byometric_key || `BIO-${Date.now()}`,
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
      throw error;
    }
  }

  /**
   * Obtiene todos los usuarios de la base de datos del cliente
   */
  async findAll(clientId: number): Promise<any[]> {
    try {
      // 1. Obtener información del cliente
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        select: { url_db: true },
      });

      if (!client) {
        throw new NotFoundException(`Cliente con ID ${clientId} no encontrado`);
      }

      // 2. Conectar a la base de datos del cliente
      if (!client.url_db) {
        throw new NotFoundException(`El cliente con ID ${clientId} no tiene una URL de base de datos válida`);
      }
      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        clientId,
      );

      // 3. Obtener todos los usuarios
      return tenantDb.user.findMany({
        include: {
          typeUser: true,
        },
      });
    } catch (error) {
      this.logger.error(`Error al obtener usuarios: ${error.message}`);
      throw error;
    }
  }
}