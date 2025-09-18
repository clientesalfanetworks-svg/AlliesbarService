import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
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

    @ApiProperty({
        description: 'Si es false, devuelve todos los registros sin paginación',
        required: false,
    })
    @IsOptional()
    @IsBoolean()
    @Transform(({ value }) => {
        if (value === 'true') return true;
        if (value === 'false') return false;
        if (value === true || value === false) return value;
        return true; // valor por defecto
    })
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