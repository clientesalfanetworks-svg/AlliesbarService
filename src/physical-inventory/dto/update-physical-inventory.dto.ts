import { PartialType } from '@nestjs/swagger';
import { CreatePhysicalInventoryDto } from './create-physical-inventory.dto';

export class UpdatePhysicalInventoryDto extends PartialType(CreatePhysicalInventoryDto) {}
