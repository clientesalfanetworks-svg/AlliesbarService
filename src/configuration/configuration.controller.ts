import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  NotFoundException,
  ConflictException,
  ParseIntPipe,
} from '@nestjs/common';
import { ConfigurationService } from './configuration.service';
import { CreateConfigurationDto } from './dto/create-configuration.dto';
import { UpdateConfigurationDto } from './dto/update-configuration.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';

const RESOURCE_KEY = 'configuration';
enum ACTIONS {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
}

@ApiTags('configurations')
@Controller('configuration')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ConfigurationController {
  constructor(private readonly configurationService: ConfigurationService) {}

  @Post()
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.CREATE })
  @ApiOperation({ summary: 'Create a new configuration' })
  @ApiResponse({ status: 201, description: 'Configuration created' })
  async create(@Body() createConfigurationDto: CreateConfigurationDto, @Req() req) {
    // asignar id_user desde token
    const userId = req.user.userId ?? req.user.sub;
    if (userId) (createConfigurationDto as any).id_user = parseInt(String(userId));
    const response = await this.configurationService.create(createConfigurationDto, req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }

  @Get()
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  @ApiOperation({ summary: 'Get all configurations' })
  @ApiResponse({ status: 200, description: 'List of configurations' })
  async findAll(@Req() req) {
    const response = await this.configurationService.findAll(req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }

  @Get(':id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  @ApiOperation({ summary: 'Get a configuration by ID' })
  @ApiResponse({ status: 200, description: 'Configuration found' })
  @ApiResponse({ status: 404, description: 'Configuration not found' })
  async findOne(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const response = await this.configurationService.findOne(id, req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }

  @Patch(':id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.UPDATE })
  @ApiOperation({ summary: 'Update a configuration by ID' })
  @ApiResponse({ status: 200, description: 'Configuration updated' })
  @ApiResponse({ status: 404, description: 'Configuration not found' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateConfigurationDto: UpdateConfigurationDto,
    @Req() req,
  ) {
    // asegurar id_user si viene del token
    const userId = req.user.userId ?? req.user.sub;
    if (userId) (updateConfigurationDto as any).id_user = parseInt(String(userId));

    const response = await this.configurationService.update(id, updateConfigurationDto, req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }

  @Delete(':id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.DELETE })
  @ApiOperation({ summary: 'Delete a configuration by ID' })
  @ApiResponse({ status: 200, description: 'Configuration deleted' })
  @ApiResponse({ status: 404, description: 'Configuration not found' })
  async remove(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const response = await this.configurationService.remove(id, req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }
}