import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service'; // Ajusta la ruta si tu PrismaService está en otro lugar
import { CreatePqrDto } from './dto/create-pqr.dto';
import { UpdatePqrDto } from './dto/update-pqr.dto';

@Injectable()
export class PqrService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createPqrDto: CreatePqrDto) {
    return this.prisma.pQR.create({
      data: {
        ...createPqrDto,
      },
    });
  }

  async findAll() {
    return this.prisma.pQR.findMany();
  }

  async findOne(id: number) {
    return this.prisma.pQR.findUnique({
      where: { id },
    });
  }

  async update(id: number, updatePqrDto: UpdatePqrDto) {
    return this.prisma.pQR.update({
      where: { id },
      data: {
        ...updatePqrDto,
      },
    });
  }

  async remove(id: number) {
    return this.prisma.pQR.delete({
      where: { id },
    });
  }
}