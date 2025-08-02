import { Controller, Get, NotFoundException, Param, ParseIntPipe, Query, Req, UseGuards } from '@nestjs/common';
import { InventoryLabelService } from './inventory-label.service';
import { JwtAuthGuard } from 'src/auth/guard/wt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { FilterInventoryLabelDto } from './dto/filter-inventory-label.dto';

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
            if (response.status === 404) {
                  throw new NotFoundException(response["message"]);
            }
            return response;
      }

      @Get(':id')
      async getInventoryLabelById(@Req() req: any, @Param('id', ParseIntPipe) id: number): Promise<any> {
            console.log("Fetching inventory label with ID:", req.user.clientId);
            const clientId = req.user.clientId;
            const response = await this.inventoryLabelService.findOne(id, clientId);
            if (response.status === 404) {
                  throw new NotFoundException(response["message"]);
            }
            return response;
      }

      @Get('filter')
      async getLabelsByFilters(@Query() filters: FilterInventoryLabelDto, @Req() req: any) {
            const clientId = req.user.clientId;
            return await this.inventoryLabelService.findByFilters(filters, clientId);
      }
}
