import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, Query } from '@nestjs/common';
import { PqrService } from './pqr.service';
import { CreatePqrDto } from './dto/create-pqr.dto';
import { UpdatePqrDto } from './dto/update-pqr.dto';
import { SuperAdminGuard } from 'src/auth/guard/super-admin.guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { RolesGuard } from 'src/auth/guard/role.guard';
import { PaginatedPqrQueryDto } from './dto/filter-pqr.dto';

@Controller('pqr')
export class PqrController {
  constructor(private readonly pqrService: PqrService) { }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async create(@Body() createPqrDto: CreatePqrDto, @Req() req: any) {
    createPqrDto.id_client = req.user.clientId;
    createPqrDto.id_user_client = req.user.userId;
    const response = await this.pqrService.create(createPqrDto);
    return response;
  }

  @Get()
  @UseGuards(SuperAdminGuard)
  @ApiBearerAuth()
  findAll() {
    return this.pqrService.findAll();
  }

  @Get('paginate')
  @UseGuards(SuperAdminGuard)
  @ApiBearerAuth()
  async paginate(@Query() query: PaginatedPqrQueryDto) {
    return this.pqrService.paginate(query);
  }


  @Get(':id')
  @UseGuards(SuperAdminGuard)
  @ApiBearerAuth()
  findOne(@Param('id') id: string) {
    return this.pqrService.findOne(+id);
  }

  @Patch(':id')
  @UseGuards(SuperAdminGuard)
  @ApiBearerAuth()
  update(@Param('id') id: string, @Body() updatePqrDto: UpdatePqrDto) {
    return this.pqrService.update(+id, updatePqrDto);
  }

  @Delete(':id')
  @UseGuards(SuperAdminGuard)
  @ApiBearerAuth()
  remove(@Param('id') id: string) {
    return this.pqrService.remove(+id);
  }
}
