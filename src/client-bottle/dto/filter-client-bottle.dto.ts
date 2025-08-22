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
 * DTO para filtrar y controlar la paginación de BottleClient (tenant schema).
 * Sigue la misma estructura y convenciones que los otros Filter*Dto del proyecto.
 */
export class FilterClientBottleDto {
  @ApiPropertyOptional({ description: 'ID de la botella (tenant)', example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  id?: number;

  @ApiPropertyOptional({ description: 'ID del usuario propietario (id_user)', example: 10 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  id_user?: number;

  @ApiPropertyOptional({ description: 'Nombre de la botella', example: 'Don Julio 70' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Marca', example: 'Don Julio' })
  @IsOptional()
  @IsString()
  brand?: string;

  @ApiPropertyOptional({ description: 'Tipo (enum token) - TypeBottleClient', example: 'AGED' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: 'Categoría (enum token) - CategoryBottleClient', example: 'TEQUILA' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'Color (enum token) - ColorClient', example: 'BLACK' })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional({ description: 'Barcode exacto', example: '5000281056265' })
  @IsOptional()
  @IsString()
  barcode?: string;

  @ApiPropertyOptional({
    description: 'Texto de búsqueda (name, brand, barcode, global_id)',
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

export class PaginatedClientBottleQueryDto extends FilterClientBottleDto {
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