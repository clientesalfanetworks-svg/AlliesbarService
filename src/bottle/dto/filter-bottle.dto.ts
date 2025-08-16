import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

/**
 * DTO para filtrar y controlar la paginación de botellas (admin schema).
 * Sigue la misma estructura y convenciones que FilterInventoryDto.
 */
export class FilterBottleDto {
  @ApiPropertyOptional({ description: 'ID de la botella', example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  id?: number;

  @ApiPropertyOptional({ description: 'ID del super/owner', example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  id_super?: number;

  @ApiPropertyOptional({ description: 'Marca de la botella', example: 'Don Julio' })
  @IsOptional()
  @IsString()
  brand?: string;

  @ApiPropertyOptional({ description: 'Tipo de botella (enum token)', example: 'AGED' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: 'Categoría de botella (enum token)', example: 'TEQUILA' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'Color (enum token)', example: 'BLACK' })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional({ description: 'Texto de búsqueda (nombre, marca, barcode)', example: 'Don Julio' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    description: 'Desactivar paginación (true para obtener todos los registros)',
    required: false,
    default: false,
    type: Boolean,
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  activatePaginated?: boolean;
}

export class PaginatedBottleQueryDto extends FilterBottleDto {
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