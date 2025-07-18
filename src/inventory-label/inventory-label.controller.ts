import { Controller, Get, NotFoundException, Param, ParseIntPipe, Req, UseGuards } from '@nestjs/common';
import { InventoryLabelService } from './inventory-label.service';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('inventory-label')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class InventoryLabelController {
      constructor(private readonly inventoryLabelService: InventoryLabelService) { }

      @Get()
      async getAllInventoryLabels(@Req() req: any): Promise<any> {
            console.log("Fetching all inventory labels for client ID:", req.user.clientId);
            const clientId = req.user.clientId;
            console.log("Client ID:", clientId);
            const response = await this.inventoryLabelService.findAll(clientId);
            if (response["status "] === 404) {
                  throw new NotFoundException(response["message"]);
            }
            return response;
      }

      @Get(':id')
      async getInventoryLabelById(@Req() req: any, @Param('id', ParseIntPipe) id: number): Promise<any> {
            console.log("Fetching inventory label with ID:", req.user.clientId);
            const clientId = req.user.clientId;
            const response = await this.inventoryLabelService.findOne(id, clientId);
            if (response["status "] === 404) {
                  throw new NotFoundException(response["message"]);
            }
            return response;
      }
}
