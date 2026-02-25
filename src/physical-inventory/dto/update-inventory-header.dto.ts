import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsBoolean, IsOptional, IsDateString, IsInt } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateInventoryHeaderDto {
  @ApiPropertyOptional({ 
    example: 'Inventario Mensual Actualizado', 
    description: 'Nombre actualizado del inventario' 
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: '2026-02-07', description: 'Inventory date' })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiPropertyOptional({ example: '14:30', description: 'Inventory time' })
  @IsOptional()
  @IsString()
  time?: string;

  @ApiPropertyOptional({ 
    example: false, 
    description: 'Marks this as the baseline/initial inventory'
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  is_baseline?: boolean;

  @ApiPropertyOptional({ 
    example: 1, 
    description: 'ID of the station/counter where inventory was taken'
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id_station?: number;
}
