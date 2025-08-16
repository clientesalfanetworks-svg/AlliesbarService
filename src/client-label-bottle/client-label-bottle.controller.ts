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
  ParseIntPipe,
} from '@nestjs/common';
import { ClientLabelBottleService } from './client-label-bottle.service';
import { CreateClientLabelBottleDto } from './dto/create-client-label-bottle.dto';
import { UpdateClientLabelBottleDto } from './dto/update-client-label-bottle.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';

const RESOURCE_KEY = 'bottle';
enum ACTIONS {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  SYNC = 'synchronize',
}

@Controller('client-label-bottle')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ClientLabelBottleController {
  constructor(
    private readonly clientLabelBottleService: ClientLabelBottleService,
  ) {}

  @Post()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.CREATE,
  })
  async create(
    @Body() createClientLabelBottleDto: CreateClientLabelBottleDto,
    @Req() req: any,
  ) {
    const clientId = req.user.clientId;
    return this.clientLabelBottleService.create(
      createClientLabelBottleDto,
      clientId,
    );
  }

  @Get()
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  findAll(@Req() req: any) {
    const clientId = req.user.clientId;
    return this.clientLabelBottleService.findAll(clientId);
  }

  @Get(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.READ,
  })
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.clientLabelBottleService.findOne(id, req.user.clientId);
  }

  @Patch(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.UPDATE,
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateClientLabelBottleDto: UpdateClientLabelBottleDto,
    @Req() req: any,
  ) {
    return this.clientLabelBottleService.update(
      id,
      updateClientLabelBottleDto,
      req.user.clientId,
    );
  }

  @Delete(':id')
  @RequirePermissions({
    resource: RESOURCE_KEY,
    action: ACTIONS.DELETE,
  })
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.clientLabelBottleService.remove(id, req.user.clientId);
  }
}
