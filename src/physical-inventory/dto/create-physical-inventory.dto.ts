import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsBoolean,
  IsOptional,
  IsDateString,
  IsArray,
  ValidateNested,
  IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreatePhysicalInventoryDetailDto } from './create-physical-inventory-detail.dto';

export class CreatePhysicalInventoryDto {
  @ApiPropertyOptional({
    example: 'Inventario Semanal 2026-02-07',
    description:
      'Nombre del inventario. Si no se proporciona, se genera automáticamente.',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: '2026-02-07', description: 'Inventory date' })
  @IsDateString()
  date: string;

  @ApiProperty({ example: '14:30', description: 'Inventory time' })
  @IsString()
  time: string;

  @ApiPropertyOptional({
    example: false,
    description:
      'Marks this as the baseline/initial inventory when starting with AlliesBar',
    default: false,
    required: false,
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  is_baseline?: boolean;

  @ApiPropertyOptional({
    example: 1,
    description: 'Station ID where inventory is taken',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  id_station?: number;

  @ApiProperty({
    type: [CreatePhysicalInventoryDetailDto],
    description: 'Array of inventory details (bottles)',
    example: [
      { id_bottle: 1, quantity: 10, cost: 15.5 },
      { id_bottle: 2, quantity: 5, cost: 20.0 },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePhysicalInventoryDetailDto)
  details: CreatePhysicalInventoryDetailDto[];

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  id_user?: number;
}
