import { PartialType } from '@nestjs/swagger';
import { CreateClientBottleDto } from './create-client-bottle.dto';

export class UpdateClientBottleDto extends PartialType(CreateClientBottleDto) {}
