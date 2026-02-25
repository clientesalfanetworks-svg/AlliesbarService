import { PartialType } from '@nestjs/swagger';
import { CreatePhysicalInventoryDetailDto } from './create-physical-inventory-detail.dto';

export class UpdatePhysicalInventoryDetailDto extends PartialType(CreatePhysicalInventoryDetailDto) {}
