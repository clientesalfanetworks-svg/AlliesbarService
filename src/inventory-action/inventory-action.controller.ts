import { Controller } from '@nestjs/common';
import { InventoryActionService } from './inventory-action.service';

@Controller('inventory-action')
export class InventoryActionController {
  constructor(private readonly inventoryActionService: InventoryActionService) {}
}
