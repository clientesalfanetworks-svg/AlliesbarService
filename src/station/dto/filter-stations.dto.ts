import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean,  IsISO8601, IsNumber, IsOptional, IsString } from 'class-validator';

export class FilterStationDto {
   
    @ApiPropertyOptional({ description: 'Estado de la estacion', example: true })
    @IsOptional()
    @Transform(({ value }) => {
        if (value === 'true') return true;
        if (value === 'false') return false;
        if (value === true || value === false) return value;
        return undefined; // valor por defecto
    })
    @IsBoolean()
    isActive?: boolean;

    @ApiPropertyOptional({ description: 'Filtar por estacion', example: '1' })
    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    id_station?: number;


    @ApiPropertyOptional({ description: 'Buscar por marca o categoría', example: 'Absolut' })
    @IsOptional()
    @IsString()
    search?: string;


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

export class FilterSettingsStationDto extends PickType(FilterStationDto, [ 'search'] as const) {}

export class PaginatedStationQueryDto extends FilterStationDto {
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

export class PaginatedSettingsStationQueryDto extends FilterSettingsStationDto {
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