import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, ParseIntPipe } from '@nestjs/common';
import { BottleLabelService } from './bottle-label.service';
import { CreateBottleLabelDto } from './dto/create-bottle-label.dto';
import { UpdateBottleLabelDto } from './dto/update-bottle-label.dto';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';

@Controller('bottle-label')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BottleLabelController {
  constructor(private readonly bottleLabelService: BottleLabelService) { }

  @Post()
  create(@Body() createBottleLabelDto: CreateBottleLabelDto, @Req() req: any) {
    const clientId = req.user.clientId;
    const userId = req.user.sub;
    return this.bottleLabelService.create(createBottleLabelDto, clientId, userId);
  }

  @Get()
  findAll(@Req() req: any) {
    const clientId = req.user.clientId;
    return this.bottleLabelService.findAll(parseInt(clientId));
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    const clientId = req.user.clientId;
    return this.bottleLabelService.findOne(id, parseInt(clientId));
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() updateBottleLabelDto: UpdateBottleLabelDto, @Req() req: any) {
    const clientId = req.user.clientId;
    return this.bottleLabelService.update(id, updateBottleLabelDto, parseInt(clientId));
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    const clientId = req.user.clientId;
    return this.bottleLabelService.remove(id, parseInt(clientId));
  }
}
