import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSuperUserDto } from './dto/create-super-user.dto';
import { UpdateSuperUserDto } from './dto/update-super-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SuperUserService {
  constructor(private readonly prisma: PrismaService) { }

  async create(createSuperUserDto: CreateSuperUserDto) {

    try {
      // Verificar si el email_personal ya existe
      const existingUser = await this.prisma.super.findUnique({
        where: { email_personal: createSuperUserDto.email_personal },
      });

      if (existingUser) {
        throw new ConflictException('El correo electrónico ya está registrado');
      }

      // Encriptar la contraseña
      const hashedPassword = await bcrypt.hash(createSuperUserDto.password, 10);

      // Crear el super usuario con la contraseña encriptada
      const superUser = await this.prisma.super.create({
        data: {
          name: createSuperUserDto.name,
          email_personal: createSuperUserDto.email_personal,
          password: hashedPassword,
          code_country: createSuperUserDto.code_country,
          whatsapp_personal: createSuperUserDto.whatsapp_personal,
          byometric_key: createSuperUserDto.byometric_key,
          whatsapp_attention_client: createSuperUserDto.whatsapp_attention_client,
          email_contact: createSuperUserDto.email_contact,
          username: createSuperUserDto.username,
          // Otros campos según tu esquema
        },
      });

      // No devuelver la contraseña
      const { password, ...result } = superUser;
      return result;
    } catch (error) {
     if(error.code === 'P2002') {
      throw new ConflictException(`El ${error.meta.target} ya está registrado`);
     }
    }

  }

  async findAll() {
    const superUsers = await this.prisma.super.findMany({
      select: {
        id: true,
        name: true,
        email_personal: true,
        cretedAt: true,
        updatedAt: true,
      },
    });
    return superUsers;
  }

  async findUsername(username: string) {
    const user = await this.prisma.super.findFirst({
      where: { username }
    })
    return user;
  }

  async findOne(id: number) {
    const superUser = await this.prisma.super.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email_personal: true,
        cretedAt: true,
        updatedAt: true,
      },
    });

    if (!superUser) {
      throw new NotFoundException(`Super usuario con ID ${id} no encontrado`);
    }

    return superUser;
  }

  async update(id: number, updateSuperUserDto: UpdateSuperUserDto) {
    // Verificar si existe
    const existingSuperUser = await this.prisma.super.findUnique({
      where: { id },
    });

    if (!existingSuperUser) {
      throw new NotFoundException(`Super usuario con ID ${id} no encontrado`);
    }

    // Preparar datos para actualizar
    const updateData: any = {};

    if (updateSuperUserDto.name) {
      updateData.name = updateSuperUserDto.name;
    }

    if (updateSuperUserDto.email_personal) {
      // Verificar si el nuevo email_personal ya está en uso
      if (updateSuperUserDto.email_personal !== existingSuperUser.email_personal) {
        const email_personalExists = await this.prisma.super.findFirst({
          where: {
            email_personal: updateSuperUserDto.email_personal,
            id: { not: id },
          },
        });

        if (email_personalExists) {
          throw new ConflictException('El correo electrónico ya está registrado');
        }
      }

      updateData.email_personal = updateSuperUserDto.email_personal;
    }

    // Actualizar contraseña si se proporciona
    if (updateSuperUserDto.password) {
      updateData.password = await bcrypt.hash(updateSuperUserDto.password, 10);
    }

    // Actualizar el usuario
    const updatedUser = await this.prisma.super.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email_personal: true,
        cretedAt: true,
        updatedAt: true,
      },
    });

    return updatedUser;
  }

  async remove(id: number) {
    // Verificar que no tenga clientes asociados
    const clientCount = await this.prisma.client.count({
      where: { id_super: id },
    });

    if (clientCount > 0) {
      throw new ConflictException(`No se puede eliminar. El super usuario tiene ${clientCount} clientes asociados.`);
    }

    // Verificar si existe
    const existingSuperUser = await this.findOne(id)

    if (!existingSuperUser) {
      throw new NotFoundException(`Super usuario con ID ${id} no encontrado`);
    }

    await this.prisma.super.delete({
      where: { id },
    });

    return { id, message: 'Super usuario eliminado correctamente' };
  }

  // Método para validar credenciales (usado por AuthService)
  async validateSuperUser(email_personal: string, password: string) {
    const superUser = await this.prisma.super.findUnique({
      where: { email_personal },
    });
    if (!superUser) {
      return null;
    }

    const passwordValid = await bcrypt.compare(password, superUser.password);

    if (!passwordValid) {
      return null;
    }

    const { password: _, ...result } = superUser;
    return result;
  }
}