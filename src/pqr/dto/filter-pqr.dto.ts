import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsNumber, IsString, IsEnum, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';
import { PqrStatus } from '@prisma/client'; // Ajusta la importación si usas enums locales

export class FilterPqrDto {
  @ApiPropertyOptional({ description: 'ID del cliente (tenant)', example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  id_client?: number;

  @ApiPropertyOptional({ description: 'Estado de la solicitud', enum: PqrStatus })
  @IsOptional()
  @IsEnum(PqrStatus)
  status?: PqrStatus;

  @ApiPropertyOptional({ description: 'Código UPC de la botella', example: '083664107360' })
  @IsOptional()
  @IsString()
  upc?: string;

  @ApiPropertyOptional({ description: 'Buscar por nombre, marca, tipo, categoría o UPC', example: 'Glenfiddich' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Desactivar paginación (true para obtener todos los registros)',
    default: false,
    type: Boolean,
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  activatePaginated?: boolean;
}

export class PaginatedPqrQueryDto extends FilterPqrDto {
  @ApiPropertyOptional({ description: 'Página actual', default: 1, minimum: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number;

  @ApiPropertyOptional({ description: 'Elementos por página', default: 10, maximum: 50 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  limit?: number;
}