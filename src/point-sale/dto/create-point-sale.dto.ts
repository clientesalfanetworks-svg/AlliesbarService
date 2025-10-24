import { ApiProperty, ApiPropertyOptional, ApiHideProperty } from '@nestjs/swagger';
import { PaymentMethod } from '../../../prisma/node_modules/.prisma/client-tenant';
import {
    IsString,
    IsNumber,
    IsEnum,
    IsOptional,
    IsInt,
    IsArray,
    ValidateNested,
    ArrayMinSize,
    Min,
    IsBoolean,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class PointSaleCocktailDto {
    @ApiProperty({ description: 'Cocktail ID', example: 1 })
    @IsInt()
    id_cocktail: number;

    @ApiPropertyOptional({ description: 'Quantity of this cocktail in the sale', example: 1 })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(1)
    quantity?: number;
}

export class PointSaleInventoryDto {
    @ApiProperty({ description: 'Inventory ID (stock item)', example: 1 })
    @IsInt()
    id_inventory: number;
}

export class CreatePointSaleDto {
    @ApiProperty({ description: 'Client name or identifier', example: 'Walk-in client' })
    @IsString()
    client: string;

    @ApiProperty({ description: 'Payment method', example: 'CASH', enum: PaymentMethod })
    @IsEnum(PaymentMethod)
    payment_method: PaymentMethod;

    @ApiProperty({ description: 'Total amount of the sale', example: 25.5 })
    @Type(() => Number)
    @IsNumber()
    @IsOptional()
    total: number;

    @ApiPropertyOptional({ description: 'Tax amount applied to the sale', example: 2.5 })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(0)
    tax?: number;

    @ApiPropertyOptional({ description: 'List of cocktails included in the sale', type: [PointSaleCocktailDto] })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => PointSaleCocktailDto)
    @ArrayMinSize(0)
    cocktails?: PointSaleCocktailDto[];

    @ApiPropertyOptional({ description: 'List of inventory items used in the sale', type: [PointSaleInventoryDto] })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => PointSaleInventoryDto)
    @ArrayMinSize(0)
    inventories?: PointSaleInventoryDto[];

    @ApiPropertyOptional({ description: 'tax activation config' })
    @IsOptional()
    @Transform(({ value }) => {
        if (value === 'true') return true;
        if (value === 'false') return false;
        if (typeof value === 'boolean') return value;
        return Boolean(value);
    })
    @IsBoolean()
    isTax?: boolean;

    @ApiHideProperty()
    @IsOptional()
    @IsInt()
    id_user: number;

    
    @ApiPropertyOptional({ description: 'id station' })
    @IsOptional()
    @IsInt()
    id_station: number;
}