import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  ParseIntPipe,
  UseGuards,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { NotificationClientService } from './notification-client.service';
import { UpdateNotificationClientDto } from './dto/update-notification-client.dto';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';


@Controller('notification-client')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NotificationClientController {
  constructor(
    private readonly notificationClientService: NotificationClientService,
  ) { }

  @Get()
  async findAll(@Req() req) {
    const response = await this.notificationClientService.findAll(
      req.user.clientId,
    );
    if (response['status'] === 404) {
      throw new NotFoundException(response['message']);
    } else if (response['status'] === 409) {
      throw new ConflictException(response['message']);
    }
    return response;
  }

  @Get(':id')

  async findOne(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const response = await this.notificationClientService.findOne(
      id,
      req.user.clientId,
    );
    if (response['status'] === 404) {
      throw new NotFoundException(response['message']);
    } else if (response['status'] === 409) {
      throw new ConflictException(response['message']);
    }
    return response;
  }

  @Patch(':id')

  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateNotificationClientDto: UpdateNotificationClientDto,
    @Req() req,
  ) {
    const response = await this.notificationClientService.update(
      +id,
      updateNotificationClientDto,
      req.user.clientId,
    );
    if (response['status'] === 404) {
      throw new NotFoundException(response['message']);
    } else if (response['status'] === 409) {
      throw new ConflictException(response['message']);
    }
    return response;
  }

  @Delete(':id')

  async remove(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const response = await this.notificationClientService.remove(
      id,
      req.user.clientId,
    );
    if (response['status'] === 404) {
      throw new NotFoundException(response['message']);
    } else if (response['status'] === 409) {
      throw new ConflictException(response['message']);
    }
    return response;
  }
}
