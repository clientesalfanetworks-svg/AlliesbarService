import { PartialType } from '@nestjs/swagger';
import { CreateClientLabelBottleDto } from './create-client-label-bottle.dto';

export class UpdateClientLabelBottleDto extends PartialType(CreateClientLabelBottleDto) {}
