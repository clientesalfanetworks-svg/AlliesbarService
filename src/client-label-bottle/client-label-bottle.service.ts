import { Injectable } from '@nestjs/common';
import { CreateClientLabelBottleDto } from './dto/create-client-label-bottle.dto';
import { UpdateClientLabelBottleDto } from './dto/update-client-label-bottle.dto';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { stat } from 'fs';
import { QrcodeService } from 'src/common/service/qrcode.service';

@Injectable()
export class ClientLabelBottleService {
  constructor(private tenantPrisma: TenantPrismaService, private qrcodeService: QrcodeService) { }
  async create(createClientLabelBottleDto: CreateClientLabelBottleDto, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      // Crear la etiqueta de botella específica para el cliente
      const newLabel = await tenantDb.bottleLabel.create({
        data: {
          QR: createClientLabelBottleDto.QR,
          id_bottle: createClientLabelBottleDto.id_bottle,
        },
      });
      return newLabel;
    } catch (error) {
      console.error('Error creating client label bottle:', error);
      throw new Error('Failed to create client label bottle');
    }
  }

  async findAll(clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.bottleLabel.findMany({
        include: {
          bottle: true, // Incluir información de la botella relacionada
        },
      });
      if (!response || response.length === 0) {
        return { message: 'No client label bottles found', status: 404 };
      }

      const bottlesWithQR = await Promise.all(response.map(async (bottle) => {
        const qrCodeUrl = await this.qrcodeService.generateQRAsDataURL(`allies-bar://bottles/${bottle.QR}`);
        return {
          id: bottle.id,
          QR: qrCodeUrl,
          id_bottle: bottle.id_bottle,
          bottle: bottle.bottle, // Información de la botella relacionada
        };
      }));
      return bottlesWithQR;
    } catch (error) {
      console.error('Error fetching client label bottles:', error);
      throw new Error('Failed to fetch client label bottles');

    }
  }

  async findOne(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const response = await tenantDb.bottleLabel.findUnique({
        where: { id },
        include: {
          bottle: true, // Incluir información de la botella relacionada
        },
      });
      if (!response) {
        return { message: `Client label bottle with ID ${id} not found`, status: 404 };

      }
      const bottlesWithQR = await this.qrcodeService.generateQRAsDataURL(`allies-bar://bottles/${response.QR}`);
      response.QR = bottlesWithQR; // Actualizar el QR con la URL generada
      return response;
    } catch (error) {
      console.error(`Error fetching client label bottle with ID ${id}:`, error);
      throw new Error(`Failed to fetch client label bottle with ID ${id}`);

    }
  }

  async update(id: number, updateClientLabelBottleDto: UpdateClientLabelBottleDto, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const existingLabel = await this.findOne(id, clientId);
      if (!existingLabel) {
        return existingLabel
      }
      const updatedLabel = await tenantDb.bottleLabel.update({
        where: { id },
        data: {
          QR: updateClientLabelBottleDto.QR,
          id_bottle: updateClientLabelBottleDto.id_bottle,
        },
      });
      return updatedLabel;
    } catch (error) {
      console.error(`Error updating client label bottle with ID ${id}:`, error);
      throw new Error(`Failed to update client label bottle with ID ${id}`);
    }
  }

  async remove(id: number, clientId: number): Promise<string> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const existingLabel = await this.findOne(id, clientId);
      if (!existingLabel) {
        return existingLabel
      }
      await tenantDb.bottleLabel.delete({
        where: { id },
      });
      return `Client label bottle with ID ${id} has been successfully deleted`;
    } catch (error) {
      console.error(`Error deleting client label bottle with ID ${id}:`, error);
      throw new Error(`Failed to delete client label bottle with ID ${id}`);
    }
  }
}
