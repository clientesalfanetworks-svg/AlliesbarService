import { Injectable } from '@nestjs/common';
import { CreateBottleLabelDto } from './dto/create-bottle-label.dto';
import { UpdateBottleLabelDto } from './dto/update-bottle-label.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { QrcodeService } from 'src/common/service/qrcode.service';

@Injectable()
export class BottleLabelService {
  constructor(private prisma: PrismaService, private tenantPrisma: TenantPrismaService, private qrcodeService: QrcodeService) { }

  async create(createBottleLabelDto: CreateBottleLabelDto, clientId: number, userId: number) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const newBottleLabel = await tenantDb.bottleLabel.create({
        data: {
          QR: createBottleLabelDto.QR,
          id_bottle: createBottleLabelDto.id_bottle,
        }
      })
      return newBottleLabel;
    } catch (error) {
      console.error(`Error al crear etiqueta de botella: ${error.message}`);
      throw new Error(`Error al crear etiqueta de botella: ${error.message}`);
    }
  }

  async findAll(clientId: number) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const bottles = await tenantDb.bottleLabel.findMany();
      const bottlesWithQR = await Promise.all(bottles.map(async (bottle) => {
        const qrCodeUrl = await this.qrcodeService.generateQRAsDataURL(`allies-bar://bottles/${bottle.QR}`);
        
        return {
          id: bottle.id,
          QR: qrCodeUrl,
          id_bottle: bottle.id_bottle,
        };
      }));
      return bottlesWithQR;
    } catch (error) {
      console.error(`Error al obtener etiquetas de botella: ${error.message}`);
      throw new Error(`Error al obtener etiquetas de botella: ${error.message}`);
    }
  }

  async findOne(id: number, clientId: number) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      const bottle = await tenantDb.bottleLabel.findUnique({
        where: { id: id },
      });
      if (!bottle) {
        return { message: `Etiqueta de botella con ID ${id} no encontrada`, status: 404 };
      }
      const qrCodeUrl = await this.qrcodeService.generateQRAsDataURL(`allies-bar://bottles/${bottle.QR}`);
      return {
        id: bottle.id,
        QR: qrCodeUrl,
        id_bottle: bottle.id_bottle,
      };
    } catch (error) {
      console.error(`Error al encontrar etiqueta de botella con ID ${id}: ${error.message}`);
      throw new Error(`Error al encontrar etiqueta de botella con ID ${id}: ${error.message}`);
    }
  }

  async update(id: number, updateBottleLabelDto: UpdateBottleLabelDto, clientId: number) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      return tenantDb.bottleLabel.update({
        where: { id: id },
        data: {
          QR: updateBottleLabelDto.QR,
          id_bottle: updateBottleLabelDto.id_bottle,
        },
      });
    } catch (error) {
      console.error(`Error al actualizar etiqueta de botella con ID ${id}: ${error.message}`);
      throw new Error(`Error al actualizar etiqueta de botella con ID ${id}: ${error.message}`);
    }
  }

  async remove(id: number, clientId: number) {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
      return tenantDb.bottleLabel.delete({
        where: { id: id },
      });
    } catch (error) {
      console.error(`Error al eliminar etiqueta de botella con ID ${id}: ${error.message}`);
      throw new Error(`Error al eliminar etiqueta de botella con ID ${id}: ${error.message}`);
    }
  }
}
