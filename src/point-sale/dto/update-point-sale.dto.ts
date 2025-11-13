import { PartialType, ApiPropertyOptional } from '@nestjs/swagger';
import { CreatePointSaleDto, PointSaleCocktailDto, PointSaleInventoryDto } from './create-point-sale.dto';
import { IsBoolean, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class UpdatePointSaleCocktailDto extends PointSaleCocktailDto {
  @ApiPropertyOptional({ description: 'Remove this cocktail from the sale', example: true })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (typeof value === 'boolean') return value;
    return Boolean(value);
  })
  @IsBoolean()
  isDelete?: boolean;
}

export class UpdatePointSaleInventoryDto extends PointSaleInventoryDto {
  @ApiPropertyOptional({ description: 'Remove this inventory from the sale', example: true })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (typeof value === 'boolean') return value;
    return Boolean(value);
  })
  @IsBoolean()
  isDelete?: boolean;
}

export class UpdatePointSaleDto extends PartialType(CreatePointSaleDto) {
  @ApiPropertyOptional({ description: 'Cocktails to add/update/remove', type: [UpdatePointSaleCocktailDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdatePointSaleCocktailDto)
  cocktails?: UpdatePointSaleCocktailDto[];

  @ApiPropertyOptional({ description: 'Inventories to add/remove', type: [UpdatePointSaleInventoryDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdatePointSaleInventoryDto)
  inventories?: UpdatePointSaleInventoryDto[];

  @ApiPropertyOptional({ description: 'Amount paid by the client', example: 50.0 })
  @IsOptional()
  @Transform(({ value }) => parseFloat(value))
  amount_paid?: number;

  @ApiPropertyOptional({ description: 'Change to return to the client', example: 5.0 })
  @IsOptional()
  @Transform(({ value }) => parseFloat(value))
  change?: number;

  @ApiPropertyOptional({ description: 'Mark the sale as paid', example: true })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (typeof value === 'boolean') return value;
    return Boolean(value);
  })
  @IsBoolean()
  isPaid?: boolean;
}
