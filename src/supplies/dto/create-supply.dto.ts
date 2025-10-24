import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import { TypeSupplies } from '../../../prisma/node_modules/.prisma/client-tenant';
import { IsString, IsEnum, IsDateString, IsOptional, IsInt, IsDate } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateSupplyDto {
    @ApiProperty({ example: 'Lima', description: 'Nombre del insumo' })
    @IsString()
    name: string;

    @ApiProperty({ example: `${Object.values(TypeSupplies).join(', ')}` })
    @IsString()
    @IsEnum(TypeSupplies, {
        message: `type debe ser uno de los siguientes valores: ${Object.values(TypeSupplies).join(', ')}`,
    })
    type: TypeSupplies;

    @ApiProperty({ example: '2025-12-31', description: 'Date in YYYY-MM-DD format' })
    @IsDate({
        message: 'expiration_date must be a valid date',
    })
    @Type(() => Date)
    expiration_date: Date;

    @ApiHideProperty()
    @IsInt()
    @IsOptional()
    id_user: number;
}
