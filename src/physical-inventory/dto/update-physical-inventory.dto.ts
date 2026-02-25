import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsBoolean, IsOptional, IsDateString, IsArray, ValidateNested, IsInt } from 'class-validator';
import { Type } from 'class-transformer';
import { UpdatePhysicalInventoryDetailDto } from './update-physical-inventory-detail.dto';

export class UpdatePhysicalInventoryDto {
  @ApiPropertyOptional({ 
    example: 'Inventario Mensual Actualizado', 
    description: 'Nombre actualizado del inventario' 
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: '2026-02-07', description: 'Inventory date', required: false })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiProperty({ example: '14:30', description: 'Inventory time', required: false })
  @IsOptional()
  @IsString()
  time?: string;

  @ApiProperty({ 
    example: false, 
    description: 'Marks this as the baseline/initial inventory',
    required: false
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  is_baseline?: boolean;

  @ApiProperty({ 
    example: 1, 
    description: 'ID of the station/counter where inventory was taken',
    required: false
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id_station?: number;

  @ApiProperty({
    type: [UpdatePhysicalInventoryDetailDto],
    description: 'Array of inventory details to update',
    required: false,
    example: [
      { id_bottle: 1, quantity: 15, cost: 16.0 }
    ]
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdatePhysicalInventoryDetailDto)
  details?: UpdatePhysicalInventoryDetailDto[];
}
