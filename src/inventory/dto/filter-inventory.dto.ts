import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CategoryBottle } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsISO8601, IsNumber, IsOptional, IsString, IsArray } from 'class-validator';
import { StatusCount } from 'src/counter/enum/status';
import { ActionType } from 'src/inventory-action/dto/create-action.dto';

export class FilterInventoryDto {
    @ApiPropertyOptional({ description: 'ID de la botella', example: 1 })
    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    id_bottle?: number;

    @IsOptional()
    @IsArray()
    @IsNumber({}, { each: true })
    @Type(() => Number)
    id_bottle_in?: number[];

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

    @ApiPropertyOptional({ description: 'End date for discharge_date range (ISO8601). If provided, discharge_date and this field will define a date range.', example: '2025-07-20' })
    @IsOptional()
    @IsISO8601()
    discharge_date_end?: string;

    @ApiPropertyOptional({ description: 'Buscar por marca o categoría', example: 'Absolut' })
    @IsOptional()
    @IsString()
    search?: string;

    @ApiPropertyOptional({ description: 'Buscar por numero de factura', example: 'IM892' })
    @IsOptional()
    @IsString()
    invoice_number?: string;

    @ApiPropertyOptional({ description: 'Buscar por código de barras de la botella', example: '7501055362820' })
    @IsOptional()
    @IsString()
    barcode?: string;

    @ApiPropertyOptional({ description: ' estado del contador', enum: StatusCount })
    @IsOptional()
    @IsEnum(StatusCount)
    statusCount?: StatusCount

    @ApiPropertyOptional({ description: 'categoria de botellas', enum: CategoryBottle })
    @IsOptional()
    @IsEnum(CategoryBottle)
    category?: CategoryBottle;

    @ApiProperty({
        description: 'Activar/desactivar paginación',
        required: false,
        default: true,
    })
    @IsOptional()
    @IsBoolean()
    activatePaginated?: boolean;

    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    lowStock?: boolean;

    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    lowLevel?: boolean;

    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    goodLevel?: boolean;


    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    criticalLevel?: boolean;

    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    abandoned?: boolean;

    @ApiPropertyOptional({ 
        description: 'Ordenar alfabéticamente por nombre de botella. true = descendente (Z-A), false = ascendente (A-Z)', 
        default: false 
    })
    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    sortDescending?: boolean;

    @ApiPropertyOptional({ 
        description: 'Reporte de uso: obtener las 10 botellas más consumidas ordenadas de mayor a menor consumo. Contempla filtros de fechas, categoría y estación.', 
        default: false 
    })
    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    usage?: boolean;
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