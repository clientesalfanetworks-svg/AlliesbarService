import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsBoolean } from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class FilterClientDto {
  @ApiPropertyOptional({ description: 'Nombre del cliente', example: 'Bar Allies' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Email del cliente', example: 'cliente@email.com' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ description: 'Ciudad', example: 'Bogotá' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: 'Estado de la base de datos', example: 'ACTIVE' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ description: 'Búsqueda general', example: 'Allies' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Desactivar paginación (false para obtener todos los registros)',
    default: true,
    type: Boolean,
  })
  @IsOptional()
  @Transform(({ value }) => value === 'false' ? false : true)
  @IsBoolean()
  activatePaginated?: boolean;
}

export class PaginatedClientQueryDto extends FilterClientDto {
  @ApiPropertyOptional({ description: 'Página actual', default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  page?: number;

  @ApiPropertyOptional({ description: 'Elementos por página', default: 10, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  limit?: number;
}