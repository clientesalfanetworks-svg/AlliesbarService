import { Injectable } from '@nestjs/common';
import { CreateWebAuthnCredentialDto } from './dto/create-web-authn-credential.dto';
import { UpdateWebAuthnCredentialDto } from './dto/update-web-authn-credential.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';

@Injectable()
export class WebAuthnCredentialService {

  constructor(
    private prisma: PrismaService,
    private tenantPrisma: TenantPrismaService,
  ) { }

  async create(createWebAuthnCredentialDto: CreateWebAuthnCredentialDto, clientId: number): Promise<any> {
    try {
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

      // 3. Crear la credencial en la BD del cliente
      const newCredential = await tenantDb.webAuthnCredential.create({
        data: {
          id_user: createWebAuthnCredentialDto.id_user,
          publicKey: createWebAuthnCredentialDto.publicKey,
          counter: createWebAuthnCredentialDto.counter || 0,
          authenticatorType: createWebAuthnCredentialDto.authenticatorType,
          deviceName: createWebAuthnCredentialDto.deviceName || null,
        },
      });
      return newCredential;
    } catch (error) {
      console.error('Error al crear la credencial WebAuthn:', error);
      return { message: 'Error al crear la credencial WebAuthn', status: 500 };
    }
  }

  async findAll(clientId: number): Promise<any> {
    try {
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        select: { url_db: true },
      });
      if (!client) {
        return { message: `Cliente con ID ${clientId} no encontrado`, status: 404 };
      }
      if (!client.url_db) {
        return { message: `El cliente con ID ${clientId} no tiene una URL de base de datos válida`, status: 404 };
      }
      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        clientId,
      );

      const credentials = await tenantDb.webAuthnCredential.findMany({
        include: {
          user: true, // Incluir información del usuario
        },
      });
      return credentials;
    } catch (error) {
      console.error('Error al obtener las credenciales WebAuthn:', error);
      return { message: 'Error al obtener las credenciales WebAuthn', status: 500 };
    }
  }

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

      // 3. Buscar la credencial por ID
      const credential = await tenantDb.webAuthnCredential.findUnique({
        where: { id },
        include: {
          user: true, // Incluir información del usuario
        },
      });
      if (!credential) {
        return { message: `Credencial WebAuthn con ID ${id} no encontrada`, status: 404 };
      }
      return credential;
    } catch (error) {
      console.error(`Error al obtener la credencial WebAuthn por ID: ${error.message}`);
      return { message: `Error al obtener la credencial WebAuthn con ID ${id}`, status: 500 };
    }
  }

  async update(id: number, updateWebAuthnCredentialDto: UpdateWebAuthnCredentialDto, clientId: number): Promise<any> {
    try {
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        select: { url_db: true },
      });
      if (!client) {
        return { message: `Cliente con ID ${clientId} no encontrado`, status: 404 };
      }
      if (!client.url_db) {
        return { message: `El cliente con ID ${clientId} no tiene una URL de base de datos válida`, status: 404 };
      }
      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        clientId,
      );
      // 3. Actualizar la credencial en la BD del cliente
      const updatedCredential = await tenantDb.webAuthnCredential.update({
        where: { id },
        data: {
          publicKey: updateWebAuthnCredentialDto.publicKey,
          counter: updateWebAuthnCredentialDto.counter,
          authenticatorType: updateWebAuthnCredentialDto.authenticatorType,
          deviceName: updateWebAuthnCredentialDto.deviceName || null,
        },
      });
      return updatedCredential;
    } catch (error) {

    }
  }

  async remove(id: number, clientId: number): Promise<any> {
    try {
      const client = await this.prisma.client.findUnique({
        where: { id: clientId },
        select: { url_db: true },
      })

      if (!client) {
        return { message: `Cliente con ID ${clientId} no encontrado`, status: 404 };
      }
      if (!client.url_db) {
        return { message: `El cliente con ID ${clientId} no tiene una URL de base de datos válida`, status: 404 };
      }
      const tenantDb = await this.tenantPrisma.getTenantConnection(
        client.url_db as string,
        clientId,
      );
      // 3. Eliminar la credencial en la BD del cliente
      await tenantDb.webAuthnCredential.delete({
        where: { id },
      });
      return {
        message: `Credencial WebAuthn con ID ${id} eliminada exitos
amente`, status: 200
      };

    } catch (error) {
      console.error(`Error al eliminar la credencial WebAuthn: ${error.message}`);
      return { message: `Error al eliminar la credencial WebAuthn con ID ${id}`, status: 500 };
    }
  }
}
