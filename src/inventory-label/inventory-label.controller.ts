import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { InventoryLabelService } from './inventory-label.service';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { RequirePermissions } from 'src/common/decorator/require-permissions/require-permissions.decorator';

const RESOURCE_KEY: string = 'inventory';
enum ACTIONS {
  CREATE = 'create',
  READ = 'read',
  CHECKIN = 'checkin',
  BROKEN = 'broken',
  CHECKOUT = 'checkout',
  COURTESY = 'courtesy',
}

@Controller('inventory-label')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class InventoryLabelController {
  constructor(private readonly inventoryLabelService: InventoryLabelService) {}

  @Get()
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  async getAllInventoryLabels(@Req() req: any): Promise<any> {
    const clientId = req.user.clientId;
    const response = await this.inventoryLabelService.findAll(clientId);
    if (response.status === 404) {
      throw new NotFoundException(response['message']);
    }
    return response;
  }

  @Get(':id')
  @RequirePermissions({ resource: RESOURCE_KEY, action: ACTIONS.READ })
  async getInventoryLabelById(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<any> {
    console.log('Fetching inventory label with ID:', req.user.clientId);
    const clientId = req.user.clientId;
    const response = await this.inventoryLabelService.findOne(id, clientId);
    if (response.status === 404) {
      throw new NotFoundException(response['message']);
    }
    return response;
  }

}
