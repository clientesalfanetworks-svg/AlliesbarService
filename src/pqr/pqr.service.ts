import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service'; // Ajusta la ruta si tu PrismaService está en otro lugar
import { CreatePqrDto } from './dto/create-pqr.dto';
import { UpdatePqrDto } from './dto/update-pqr.dto';
import { PaginatedPqrQueryDto } from './dto/filter-pqr.dto';
import { PaginationPqrService } from 'src/common/service/pagination/super-admin/pqr/paginate-pqr.service';
import { BottleService } from 'src/bottle/bottle.service';
import { PqrStatus } from '@prisma/client';
import { SuperUserService } from 'src/super-user/super-user.service';

@Injectable()
export class PqrService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly paginationPqrService: PaginationPqrService,
    private readonly bottleService: BottleService,
    private readonly superService: SuperUserService
  ) { }

  async create(createPqrDto: CreatePqrDto) {

    try {

      const username = await this.superService.findUsername("Sytem default")
      const bottleCreate = await this.bottleService.create({
        name: createPqrDto.bottle_name,
        type: createPqrDto.bottle_type,
        brand: createPqrDto.bottle_brand,
        cost: 0,
        color: createPqrDto.bottle_color,
        category: createPqrDto.bottle_category,
        milliliters: createPqrDto.bottle_volume_ml,
        height: createPqrDto.bottle_height_cm || 0,
        countryOfOrigin: createPqrDto.bottle_country,
        manufacture: createPqrDto.bottle_manufacture,
        barcode: createPqrDto.upc,
        container: "",
        retailPrice: createPqrDto.bottle_retail_price,
        id_super: username?.id || 0,
      });

      if(bottleCreate['status'] === 409){
        return {
          statusCode: 409,
          message: bottleCreate['message'],
        };
      }
      const response = await this.prisma.pQR.create({
        data: {
          ...createPqrDto,
          status: PqrStatus.APPROVED
        },
      });
      return response;
    } catch (error) {
      console.error(error)
      if (error.code === 'P2002') {
        return {
          statusCode: 400,
          message: 'Ya existe una solicitud de registro con este correo electrónico.',
        };
      } else if (error.code === 'P2025') {
        return {
          statusCode: 404,
          message: 'Cliente o usuario no encontrado.',
        };
      }
      throw error;
    }
  }

  async findAll() {
    return this.prisma.pQR.findMany();
  }

  async findOne(id: number) {
    
    const response = await  this.prisma.pQR.findUnique({
      where: { id },
      include: {
        client: true
      }
    });
    if(!response) {
      return {
        message: `PQR con ID ${id} no encontrada`, status: 404
      }
    }
    const bottleBarcode = await this.bottleService.findByBarcode(response.upc)
    return {...response, bottle: bottleBarcode};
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