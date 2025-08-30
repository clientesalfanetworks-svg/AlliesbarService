import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service'; // Ajusta la ruta si tu PrismaService está en otro lugar
import { CreatePqrDto } from './dto/create-pqr.dto';
import { UpdatePqrDto } from './dto/update-pqr.dto';
import { PaginatedPqrQueryDto } from './dto/filter-pqr.dto';
import { PaginationPqrService } from 'src/common/service/pagination/super-admin/pqr/paginate-pqr.service';

@Injectable()
export class PqrService {
  constructor(private readonly prisma: PrismaService, private readonly paginationPqrService: PaginationPqrService) { }

  async create(createPqrDto: CreatePqrDto) {
    const response = await this.prisma.pQR.create({
      data: {
        ...createPqrDto,
      },
    });
    return response;
  }

  async findAll() {
    return this.prisma.pQR.findMany();
  }

  async findOne(id: number) {
    return this.prisma.pQR.findUnique({
      where: { id },
      include:{
        client: true
      }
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
  async paginate(query: PaginatedPqrQueryDto) {
    return this.paginationPqrService.paginatePqr<any>({
      prisma: this.prisma,
      page: query.page,
      limit: query.limit,
      filters: query,
      activatePaginated: query.activatePaginated,
    });
  }

  async remove(id: number) {
    return this.prisma.pQR.delete({
      where: { id },
    });
  }
}