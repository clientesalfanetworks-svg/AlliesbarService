import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, ConflictException, UsePipes } from '@nestjs/common';
import { BottleService } from './bottle.service';
import { CreateBottleDto } from './dto/create-bottle.dto';
import { UpdateBottleDto } from './dto/update-bottle.dto';
import { SuperAdminGuard } from 'src/auth/guard/super-admin.guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DateValidationPipe } from 'src/common/pipe/date-validation/date-validation.pipe';

@Controller('bottle')
@UseGuards(SuperAdminGuard)
@ApiBearerAuth()
export class BottleController {
  constructor(private readonly bottleService: BottleService) { }

  @Post()
  @UsePipes(new DateValidationPipe)
  async create(@Body() createBottleDto: CreateBottleDto, @Req() req) {
    const superAdminId = req.user.sub;

    createBottleDto.id_super = superAdminId;
    const response = await this.bottleService.create(createBottleDto);
    if (response['status'] === 409) {
      throw new ConflictException(response['message']) // Return conflict error if it exists
    }
    return response;
  }

  @Get()
  findAll() {
    return this.bottleService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.bottleService.findOne(+id);
  }

  @Patch(':id')
  @UsePipes(new DateValidationPipe)
  async update(@Param('id') id: string, @Body() updateBottleDto: UpdateBottleDto) {

    const response = await this.bottleService.update(+id, updateBottleDto);

    if (response['status'] === 409) {
      throw new ConflictException(response['message']); // Return conflict error if it exists
    }
    
    return response;
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.bottleService.remove(+id);
  }
}
