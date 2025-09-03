import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Req,
  Patch,
  Param,
  Delete,
  NotFoundException,
  ConflictException,
  ParseIntPipe,
} from '@nestjs/common';
import { EventService } from './event.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';

const RESOURCE_KEY = 'event';
enum ACTIONS {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
}

@ApiTags('events')
@Controller('event')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class EventController {
  constructor(private readonly eventService: EventService) { }

  @Post()
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.CREATE })
  @ApiOperation({ summary: 'Create a new event' })
  @ApiResponse({ status: 201, description: 'Event created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid data' })
  async create(@Body() createEventDto: CreateEventDto, @Req() req) {
    const userId = req.user.userId;
    createEventDto.id_user = parseInt(userId)
    console.log(createEventDto)
    const response = await this.eventService.create(createEventDto, req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }

  @Get()
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  @ApiOperation({ summary: 'Get all events' })
  @ApiResponse({ status: 200, description: 'List of events' })
  async findAll(@Req() req) {
    const response = await this.eventService.findAll(req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }

  @Get(':id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  @ApiOperation({ summary: 'Get an event by ID' })
  @ApiResponse({ status: 200, description: 'Event found' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  async findOne(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const response = await this.eventService.findOne(id, req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }

  @Patch(':id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.UPDATE })
  @ApiOperation({ summary: 'Update an event by ID' })
  @ApiResponse({ status: 200, description: 'Event updated successfully' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  async update(
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateEventDto: UpdateEventDto,
  ) {
    const response = await this.eventService.update(id, updateEventDto, req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }

  @Delete(':id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.DELETE })
  @ApiOperation({ summary: 'Delete an event by ID' })
  @ApiResponse({ status: 200, description: 'Event deleted successfully' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  async remove(@Req() req, @Param('id', ParseIntPipe) id: number) {
    const response = await this.eventService.remove(id, req.user.clientId);
    if (response?.status === 404) throw new NotFoundException(response.message);
    if (response?.status === 409) throw new ConflictException(response.message);
    return response;
  }
}
