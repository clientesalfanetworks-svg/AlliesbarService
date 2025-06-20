import { PartialType } from '@nestjs/swagger';
import { CreateBottleLabelDto } from './create-bottle-label.dto';

export class UpdateBottleLabelDto extends PartialType(CreateBottleLabelDto) {}
