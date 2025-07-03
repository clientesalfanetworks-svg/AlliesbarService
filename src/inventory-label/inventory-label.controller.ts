import { Controller } from '@nestjs/common';
import { InventoryLabelService } from './inventory-label.service';

@Controller('inventory-label')
export class InventoryLabelController {
      constructor(private readonly inventoryLabelService: InventoryLabelService) {}
}
