import {
  Controller,
  Post,
  Body,
  HttpStatus,
  UseGuards,
  Req,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { ClientService } from './client.service';
import { CreateClientDto } from './dto/create-client.dto';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { SuperAdminGuard } from 'src/auth/guard/super-admin.guard';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';

const RESOURCE_KEY = 'client';
enum ACTIONS {
  CREATE = 'create',
}

@ApiTags('clients')
@Controller('clients')
export class ClientController {
  constructor(private readonly clientService: ClientService) {}

  @Post()
  @UseGuards(SuperAdminGuard)
  @ApiBearerAuth()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.CREATE,
    isSuper: true,
  })
  @ApiOperation({ summary: 'Create a new client with its own database' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Client created successfully',
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Bad request' })
  async create(@Body() createClientDto: CreateClientDto, @Req() req) {
    const superAdminId = req.user.sub;

    const result = await this.clientService.create(
      createClientDto,
      superAdminId,
    );
    console.log('Client created successfully:', result);
    // Verificar si lo que recibimos tiene un status (indicando error)
    if (result && 'status' in result) {
      // Es una respuesta de error
      if (result.status === 409) {
        throw new ConflictException(result.message);
      } else if (result.status === 404) {
        throw new NotFoundException(result.message);
      } else {
        return {
          statusCode: result.status || HttpStatus.BAD_REQUEST,
          message: result.message || 'Error desconocido',
          data: null,
        };
      }
    }
    return result;
  }
}
