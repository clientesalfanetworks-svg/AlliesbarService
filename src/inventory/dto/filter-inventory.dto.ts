import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsISO8601, IsNumber, IsOptional, IsString } from 'class-validator';
import { ActionType } from 'src/inventory-action/dto/create-action.dto';

export class FilterInventoryDto {
    @ApiPropertyOptional({ description: 'ID de la botella', example: 1 })
    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    id_bottle?: number;

    @ApiPropertyOptional({ description: 'ID de la estación', example: 1 })
    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    id_station?: number;

    @ApiPropertyOptional({ description: 'Estado del inventario', enum: ActionType })
    @IsOptional()
    @IsEnum(ActionType)
    status?: ActionType;

    @ApiPropertyOptional({ description: 'Fecha de descarga (ISO8601)', example: '2025-07-17' })
    @IsOptional()
    @IsISO8601()
    discharge_date?: string;

    @ApiPropertyOptional({ description: 'Buscar por marca o categoría', example: 'Absolut' })
    @IsOptional()
    @IsString()
    search?: string;

    @ApiProperty({
        description:
            'Desactivar paginación (true para obtener todos los registros)',
        required: false,
        default: false,
        type: Boolean,
    })
    @IsOptional()
    @Type(() => Boolean)
    @IsBoolean()
    activatePaginated?: boolean;
}

export class PaginatedInventoryQueryDto extends FilterInventoryDto {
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