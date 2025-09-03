import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { StatusEvent } from './create-event.dto';

/**
 * DTO para filtrar y controlar la paginación de Events (tenant schema).
 * Sigue la misma estructura y convenciones que los otros Filter*Dto del proyecto.
 */
export class FilterEventDto {
  @ApiPropertyOptional({ description: 'ID del evento', example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  id?: number;

  @ApiPropertyOptional({ description: 'ID del usuario creador', example: 10 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  id_user?: number;

  @ApiPropertyOptional({ description: 'Tipo de evento', example: 'TASTING' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: 'Número de personas', example: 50 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  number_people?: number;

  @ApiPropertyOptional({ description: 'Ubicación del evento', example: 'Main Hall' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ description: 'Fecha desde (YYYY-MM-DD)', example: '2025-01-01' })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'Fecha hasta (YYYY-MM-DD)', example: '2025-12-31' })
  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @ApiPropertyOptional({ description: 'Hora del evento (HH:MM)', example: '19:30' })
  @IsOptional()
  @IsString()
  time?: string;

  @ApiPropertyOptional({ 
    description: 'Estado del evento', 
    enum: StatusEvent, 
    example: StatusEvent.OPEN 
  })
  @IsOptional()
  @IsEnum(StatusEvent)
  status?: StatusEvent;

  @ApiPropertyOptional({
    description: 'Texto de búsqueda (type, location)',
    example: 'Tasting',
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

export class PaginatedEventQueryDto extends FilterEventDto {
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