import { Controller, Get, Post, Body, UseGuards, Req, Patch, Delete, NotFoundException, ConflictException, Param, ParseIntPipe } from '@nestjs/common';
import { UsersService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UpdateUserDto } from './dto/update-user.dto';

@ApiTags('users')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) { }

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo usuario' })
  @ApiResponse({ status: 201, description: 'Usuario creado exitosamente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  async create(@Body() createUserDto: CreateUserDto, @Req() req) {
    // El clientId se extrae del token JWT
    const response = await this.usersService.create(createUserDto, req.user.clientId);
    if (response["status"] === 404) {
      throw new NotFoundException(response["message"]);
    } else if (response["status"] === 409) {
      throw new ConflictException(response["message"]);
    }
    return response;
  }

  @Get()
  @ApiOperation({ summary: 'Obtener todos los usuarios' })
  @ApiResponse({ status: 200, description: 'Lista de usuarios' })
  async findAll(@Req() req) {
    // El clientId se extrae del token JWT
    const response = await this.usersService.findAll(req.user.clientId);
    if (response["status"] === 404) {
      throw new NotFoundException(response["message"]);
    } else if (response["status"] === 409) {
      throw new ConflictException(response["message"]);
    }
    return response;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un usuario por ID' })
  @ApiResponse({ status: 200, description: 'Usuario encontrado' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  async findOne(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const response = await this.usersService.findOne(id, req.user.clientId);
    if (response["status"] === 404) {
      throw new NotFoundException(response["message"]);
    } else if (response["status"] === 409) {
      throw new ConflictException(response["message"]);
    }
    return response;
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un usuario por ID' })
  @ApiResponse({ status: 200, description: 'Usuario actualizado exitosamente' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  async update(@Req() req, @Param('id', ParseIntPipe) id: number, @Body() updateUserDto: UpdateUserDto) {
    const response = await this.usersService.update(id, updateUserDto, req.user.clientId);
    if (response["status"] === 404) {
      throw new NotFoundException(response["message"]);
    } else if (response["status"] === 409) {
      throw new ConflictException(response["message"]);
    }
    return response;
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un usuario por ID' })
  @ApiResponse({ status: 200, description: 'Usuario eliminado exitosamente' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  async remove(@Req() req, @Param('id', ParseIntPipe) id: number) {
    const response = await this.usersService.delete(id, req.user.clientId);
    if (response["status"] === 404) {
      throw new NotFoundException(response["message"]);
    } else if (response["status"] === 409) {
      throw new ConflictException(response["message"]);
    }
    return response;
  }
}