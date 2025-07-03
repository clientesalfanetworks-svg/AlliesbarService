import { Controller } from '@nestjs/common';
import { LowsService } from './lows.service';

@Controller('lows')
export class LowsController {
  constructor(private readonly lowsService: LowsService) {}
}
