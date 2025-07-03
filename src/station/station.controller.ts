import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { StationService } from './station.service';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CreateStationDto } from './dto/station.dto';

@Controller('station')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class StationController {
  constructor(private readonly stationService: StationService) {}

  @Post('create')
  async createStation(@Body() createStationDto: CreateStationDto, @Req() req) {
    // Extraer clientId del token JWT
    const clientId = req.user.clientId;
    const userId = req.user.userId;
    return this.stationService.createStation(createStationDto, clientId, userId);
  }
}
