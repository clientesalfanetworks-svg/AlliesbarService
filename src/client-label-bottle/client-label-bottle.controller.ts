import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, ParseIntPipe } from '@nestjs/common';
import { ClientLabelBottleService } from './client-label-bottle.service';
import { CreateClientLabelBottleDto } from './dto/create-client-label-bottle.dto';
import { UpdateClientLabelBottleDto } from './dto/update-client-label-bottle.dto';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('client-label-bottle')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ClientLabelBottleController {
  constructor(private readonly clientLabelBottleService: ClientLabelBottleService) { }

  @Post()
  async create(@Body() createClientLabelBottleDto: CreateClientLabelBottleDto, @Req() req: any) {
    const clientId = req.user.clientId;
    return this.clientLabelBottleService.create(createClientLabelBottleDto, clientId);
  }

  @Get()
  findAll(@Req() req: any) {
    const clientId = req.user.clientId;
    return this.clientLabelBottleService.findAll(clientId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.clientLabelBottleService.findOne(id, req.user.clientId);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() updateClientLabelBottleDto: UpdateClientLabelBottleDto, @Req() req: any) {
    return this.clientLabelBottleService.update(id, updateClientLabelBottleDto, req.user.clientId);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.clientLabelBottleService.remove(id, req.user.clientId);
  }
}
