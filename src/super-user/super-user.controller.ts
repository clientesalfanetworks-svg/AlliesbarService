import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { SuperUserService } from './super-user.service';
import { CreateSuperUserDto } from './dto/create-super-user.dto';
import { UpdateSuperUserDto } from './dto/update-super-user.dto';
import { ApiBearerAuth } from '@nestjs/swagger';
import { SuperAdminGuard } from 'src/auth/guard/super-admin.guard';

@Controller('super-user')
@UseGuards(SuperAdminGuard)
@ApiBearerAuth()
export class SuperUserController {
  constructor(private readonly superUserService: SuperUserService) { }

  @Post()
  create(@Body() createSuperUserDto: CreateSuperUserDto) {
    return this.superUserService.create(createSuperUserDto);
  }

  @Get()
  findAll() {
    return this.superUserService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.superUserService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateSuperUserDto: UpdateSuperUserDto) {
    return this.superUserService.update(+id, updateSuperUserDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.superUserService.remove(+id);
  }
}
