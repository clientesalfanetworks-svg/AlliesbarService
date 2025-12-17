import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DatabaseService } from '../database/database.service';
import { CreateClientDto } from './dto/create-client.dto';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import * as bcrypt from 'bcrypt';
import { UpdateClientDto } from './dto/update-client.dto';
import { ImagesService } from 'src/images/images.service'; // importa tu servicio de imágenes
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class ClientService {
  private readonly logger = new Logger(ClientService.name);

  constructor(
    private prisma: PrismaService,
    private databaseService: DatabaseService,
    private imagesService: ImagesService,
    private mailService: MailService,
  ) { }

  /**
   * Crea un nuevo cliente con su propia base de datos
   */
  async create(createClientDto: CreateClientDto, superAdminId: number, logoFile?: Express.Multer.File) {
    try {
      // Procesa el archivo del logo si existe
      let logoUrl = createClientDto.logo || 'default-logo.png';

      const license = this.generateLicense(createClientDto.name);

      const client = await this.prisma.client.create({
        data: {
          name: createClientDto.name,
          email: createClientDto.email,
          country_code: createClientDto.country_code,
          whatsapp: createClientDto.whatsapp,
          address: createClientDto.address,
          logo: logoUrl,
          username: createClientDto.name,
          license,
          validity_date: new Date(createClientDto.validity_date),
          validity_time: createClientDto.validity_time || '23:59:59',
          method_payment: createClientDto.method_payment,
          date_payment: new Date(createClientDto.date_payment),
          stripe_customer_id: createClientDto.stripe_customer_id,
          stripe_subscription_id: createClientDto.stripe_subscription_id,
          city: createClientDto.city,
          db_status: 'PENDING',
          url_db: '',
          db_name: '',
          db_user: '',
          id_super: superAdminId,
        },
      });
      // 3. Crear la base de datos del cliente

      // incriptar contraseña para la base de datos
      await this.databaseService.createClientDatabase(client.id, `client-${client.id}`);

      if (logoFile) {
        const imageUploadResult = await this.imagesService.handleUpload(logoFile, client.id, "clients");
        //Actulizar logo de cliente
        await this.prisma.client.update({
          where: { id: client.id },
          data: {
            logo: imageUploadResult.url
          }
        })
        logoUrl = imageUploadResult.url;
      }

      // 4. Crear notificación
      await this.prisma.notification.create({
        data: {
          message: `Cliente "${createClientDto.name}" creado exitosamente con su base de datos`,
          status: 'UNREAD',
          id_super: superAdminId,
        },
      });

      const result = this.prisma.client.findUnique({
        where: { id: client.id },
      });
      return result;
    } catch (error) {
      this.logger.error(`Error al crear cliente: ${error.message}`);

      // Verificar si es un error de duplicado en email
      if (
        error instanceof PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        // Verificar específicamente si es el email
        if (error.meta?.target === 'Client_email_key' ||
          (Array.isArray(error.meta?.target) && error.meta.target.includes('email'))) {
          return { message: 'There is already a customer with the same email', status: 409 };
        }

        // Para otros campos duplicados
        let fieldName = 'campo';

        // Extraer nombre del campo de la restricción
        if (typeof error.meta?.target === 'string') {
          // Si es un string como "Client_email_key"
          const parts = error.meta.target.split('_');
          if (parts.length > 1) {
            fieldName = parts[1]; // Tomar la parte después del primer underscore
          }
        } else if (Array.isArray(error.meta?.target)) {
          fieldName = error.meta.target[0] || 'campo';
        }

        return { message: `There is already a client with the same ${fieldName}`, status: 409 };
      }
      throw error;
    }
  }

  async findAll() {
    try {
      const response = await this.prisma.client.findMany()
      if (!response || response.length === 0) {
        return { message: 'No se encontraron clientes', status: 404 };
      }
      return response;
    } catch (error) {
      console.error(`Error al obtener clientes: ${error.message}`);
      throw new Error('No se pudieron obtener los clientes');
    }
  }

  async findOne(id: number) {
    try {
      const response = await this.prisma.client.findUnique({
        where: { id },
      })
      if (!response) {
        return { message: 'Cliente no encontrado', status: 404 };
      }
      return response;
    } catch (error) {
      console.error(`Error al obtener cliente: ${error.message}`);
      throw new Error(`No se pudo obtener el cliente con ID ${id}`);

    }
  }

  async update(id: number, updateClientDto: UpdateClientDto, logoFile?: Express.Multer.File) {
    try {
      // Hashea la contraseña si se actualiza
      if (updateClientDto.password) {
        updateClientDto.password = await bcrypt.hash(updateClientDto.password, 10);
      }

      // Si viene archivo, elimina el anterior y guarda el nuevo
      if (logoFile) {
        // Buscar el cliente actual para obtener el nombre del archivo anterior
        const clienteActual = await this.prisma.client.findUnique({ where: { id } });
        if (clienteActual?.logo) {
          // Extraer solo el nombre del archivo del campo logo (ej: /images/clients/43.png)
          const nombreArchivo = clienteActual.logo.split('/').pop();
          if (nombreArchivo) {
            await this.imagesService.deleteImage(nombreArchivo, 'clients');
          }
        }
        // Subir y guardar la nueva imagen
        const imageUploadResult = await this.imagesService.handleUpload(logoFile, id, "clients");
        updateClientDto.logo = imageUploadResult.url;
      }

      if (updateClientDto.statusClient === 'INACTIVE') {
        updateClientDto.db_status = 'SUSPENDED';
        const clienteActual = await this.prisma.client.findUnique({ where: { id } });
        if (clienteActual) {
          const validityDateTime = new Date(`${clienteActual.validity_date.toISOString().split('T')[0]}T${clienteActual.validity_time}`);
          await this.mailService.sendLicenseExpiredEmail(clienteActual.email, clienteActual.name, validityDateTime);
        }
      } else if (updateClientDto.statusClient === 'ACTIVE') {
        updateClientDto.db_status = 'ACTIVE';
      }

      const response = await this.prisma.client.update({
        where: { id },
        data: { ...updateClientDto },
      });
      return response;
    } catch (error) {
      this.logger.error(`Error al actualizar cliente: ${error.message}`);
      if (error instanceof PrismaClientKnownRequestError && error.code === 'P2025') {
        return { message: `Cliente con ID ${id} no encontrado`, status: 404 }
      }
      throw new Error(`No se pudo actualizar el cliente con ID ${id}`);
    }
  }

  /**
   * Actualiza el logo del cliente (endpoint separado para que los clientes actualicen su imagen)
   */
  async updateClientLogo(id: number, logoFile: Express.Multer.File) {
    try {
      // Buscar el cliente actual
      const clienteActual = await this.prisma.client.findUnique({ where: { id } });

      if (!clienteActual) {
        return { message: `Cliente con ID ${id} no encontrado`, status: 404 };
      }

      // Si existe un logo anterior, eliminarlo
      if (clienteActual.logo && clienteActual.logo !== 'default-logo.png') {
        // Extraer solo el nombre del archivo del campo logo (ej: /images/clients/43.png)
        const nombreArchivo = clienteActual.logo.split('/').pop();
        if (nombreArchivo) {
          try {
            await this.imagesService.deleteImage(nombreArchivo, 'clients');
          } catch (error) {
            this.logger.warn(`No se pudo eliminar la imagen anterior: ${error.message}`);
            // Continuar aunque falle la eliminación
          }
        }
      }

      // Subir y guardar la nueva imagen
      const imageUploadResult = await this.imagesService.handleUpload(logoFile, id, "clients");

      // Actualizar solo el campo logo
      const response = await this.prisma.client.update({
        where: { id },
        data: { logo: imageUploadResult.url },
        select: {
          id: true,
          name: true,
          email: true,
          logo: true,
        },
      });

      return response;
    } catch (error) {
      this.logger.error(`Error al actualizar logo del cliente: ${error.message}`);
      if (error instanceof PrismaClientKnownRequestError && error.code === 'P2025') {
        return { message: `Cliente con ID ${id} no encontrado`, status: 404 };
      }
      throw new Error(`No se pudo actualizar el logo del cliente con ID ${id}`);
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