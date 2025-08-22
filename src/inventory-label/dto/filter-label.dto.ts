import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

/**
 * DTO para filtrar y controlar la paginación de InventoryLabel.
 */
export class FilterLabelDto {
  @ApiPropertyOptional({ description: 'ID del label', example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  id?: number;

  @ApiPropertyOptional({ description: 'ID del inventario asociado', example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  id_inventory?: number;

  @ApiPropertyOptional({ description: 'QR exacto del label', example: 'QR123456' })
  @IsOptional()
  @IsString()
  qr?: string;

  @ApiPropertyOptional({
    description: 'Texto de búsqueda (QR, inventory.barcode, bottle.brand, bottle.name)',
    example: 'Don Julio',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Desactivar paginación (true para obtener todos los registros)',
    type: Boolean,
    default: false,
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  activatePaginated?: boolean;
}

export class PaginatedLabelQueryDto extends FilterLabelDto {
  @ApiPropertyOptional({ description: 'Página actual', default: 1, minimum: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Elementos por página', default: 10, maximum: 200 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  limit?: number;
}