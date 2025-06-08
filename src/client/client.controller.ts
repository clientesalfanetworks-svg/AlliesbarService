import { Controller, Post, Body, HttpStatus } from '@nestjs/common';
import { ClientService } from './client.service';
import { CreateClientDto } from './dto/create-client.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('clients')
@Controller('clients')
export class ClientController {
  constructor(private readonly clientService: ClientService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new client with its own database' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Client created successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Bad request' })
  async create(@Body() createClientDto: CreateClientDto) {
    // Para pruebas, usamos un ID de superadmin fijo (el 1)
    const superAdminId = 1;
    
    const client = await this.clientService.create(createClientDto, superAdminId);
    if (!client) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'No se pudo crear el cliente',
        data: null,
      };
    }
    return {
      statusCode: HttpStatus.CREATED,
      message: 'Cliente creado exitosamente',
      data: {
        id: client.id,
        name: client.name,
        email: client.email,
        license: client.license,
        db_name: client.db_name,
      },
    };
  }
}