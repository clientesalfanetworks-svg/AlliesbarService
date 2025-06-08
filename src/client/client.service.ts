import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DatabaseService } from '../database/database.service';
import { CreateClientDto } from './dto/create-client.dto';

@Injectable()
export class ClientService {
  private readonly logger = new Logger(ClientService.name);

  constructor(
    private prisma: PrismaService,
    private databaseService: DatabaseService,
  ) {}

  /**
   * Crea un nuevo cliente con su propia base de datos
   */
  async create(createClientDto: CreateClientDto, superAdminId: number) {
    try {
      // 1. Generar licencia única
      const license = this.generateLicense(createClientDto.name);

      // 2. Crear el cliente en la base de datos principal
      const client = await this.prisma.client.create({
        data: {
          name: createClientDto.name,
          email: createClientDto.email,
          country_code: createClientDto.country_code,
          whatsapp: createClientDto.whatsapp,
          address: createClientDto.address,
          logo: createClientDto.logo || 'default-logo.png',
          username: createClientDto.username,
          password: createClientDto.password, // Debería encriptarse
          license,
          validity_date: new Date(createClientDto.validity_date),
          validity_time: createClientDto.validity_time || '23:59:59',
          method_payment: createClientDto.method_payment,
          date_payment: new Date(createClientDto.date_payment),
          city: createClientDto.city,
          db_status: 'PENDING',
          url_db: '',
          db_name: '',
          db_user: '',
          id_super: superAdminId,
        },
      });

      // 3. Crear la base de datos del cliente
      const connectionUrl = await this.databaseService.createClientDatabase(client.id);

      // 4. Crear notificación
      await this.prisma.notification.create({
        data: {
          message: `Cliente "${createClientDto.name}" creado exitosamente con su base de datos`,
          status: 'UNREAD',
          id_super: superAdminId,
        },
      });

      return this.prisma.client.findUnique({
        where: { id: client.id },
      });
    } catch (error) {
      this.logger.error(`Error al crear cliente: ${error.message}`);
      throw error;
    }
  }

  /**
   * Genera una licencia única para el cliente
   */
  private generateLicense(name: string): string {
    const prefix = name.substring(0, 3).toUpperCase();
    const timestamp = Date.now().toString().substring(7);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}-${timestamp}-${random}`;
  }
}