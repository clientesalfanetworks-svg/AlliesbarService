import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { RoleScope } from './create-role.dto';

export class FilterRoleDto {

    @ApiPropertyOptional({ description: 'Estado del rol' })
    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    isActive?: boolean;

    @ApiPropertyOptional({ description: 'Estado del inventario', enum: RoleScope })
    @IsOptional()
    @IsEnum(RoleScope)
    scope?: RoleScope;

    @ApiPropertyOptional({ description: 'Buscar por nombre', example: 'Absolut' })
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

export class PaginatedRoleQueryDto extends FilterRoleDto {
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