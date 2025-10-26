import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsInt, IsString, IsNumber, IsBoolean } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class FilterPointSaleDto {
  @ApiPropertyOptional({ description: 'PointSale id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id?: number;

  @ApiPropertyOptional({ description: 'User id who created the sale' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id_user?: number;

  @ApiPropertyOptional({ description: 'Client name (partial match)' })
  @IsOptional()
  @IsString()
  client?: string;

  @ApiPropertyOptional({ description: 'Payment method (enum string)' })
  @IsOptional()
  @IsString()
  payment_method?: string;

  @ApiPropertyOptional({ description: 'Minimum total' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  totalMin?: number;

  @ApiPropertyOptional({ description: 'Maximum total' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  totalMax?: number;

  @ApiPropertyOptional({ description: 'Filter by presence of tax: true => tax IS NOT NULL, false => IS NULL' })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (typeof value === 'boolean') return value;
    return value === '1' || value === 1;
  })
  @IsBoolean()
  taxPresent?: boolean;

  @ApiPropertyOptional({ description: 'Filter by cocktail id present in the sale' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  cocktail_id?: number;

  @ApiPropertyOptional({ description: 'Filter by inventory id present in the sale' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  inventory_id?: number;

  @ApiPropertyOptional({ description: 'Filter by station id present in the sale' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id_station?: number;

  @ApiPropertyOptional({ description: 'Generic search (id or client)' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Disable/enable server pagination (overrides default)' })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return !!value;
  })
  @IsBoolean()
  activatePaginated?: boolean;
}

export class PaginatedPointSaleQueryDto extends FilterPointSaleDto {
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