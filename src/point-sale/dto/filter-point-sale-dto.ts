import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber, IsEnum, IsBoolean, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from '../../../prisma/node_modules/.prisma/client-tenant';

export class FilterPointSaleDto {
  @ApiPropertyOptional({ description: 'Filter by point sale ID' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  id?: number;

  @ApiPropertyOptional({ description: 'Filter by user ID' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  id_user?: number;

  @ApiPropertyOptional({ description: 'Filter by station ID' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  id_station?: number;

  @ApiPropertyOptional({ description: 'Filter by client name (partial match)' })
  @IsOptional()
  @IsString()
  client?: string;

  @ApiPropertyOptional({ description: 'Filter by payment method', enum: PaymentMethod })
  @IsOptional()
  @IsEnum(PaymentMethod)
  payment_method?: PaymentMethod;

  @ApiPropertyOptional({ description: 'Minimum total amount' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  totalMin?: number;

  @ApiPropertyOptional({ description: 'Maximum total amount' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  totalMax?: number;

  @ApiPropertyOptional({ description: 'Filter by tax presence (true = has tax, false = no tax)' })
  @IsOptional()
  @IsBoolean()
  taxPresent?: boolean;

  @ApiPropertyOptional({ description: 'Filter by cocktail ID in sale' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  cocktail_id?: number;

  @ApiPropertyOptional({ description: 'Filter by inventory ID in sale' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  inventory_id?: number;

  @ApiPropertyOptional({ description: 'Start date for creation date filter (ISO 8601 format)' })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'End date for creation date filter (ISO 8601 format)' })
  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @ApiPropertyOptional({ description: 'Generic search term (client name or ID)' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Activate pagination' })
  @IsOptional()
  @IsBoolean()
  activatePaginated?: boolean;
}

export class PaginatedPointSaleQueryDto extends FilterPointSaleDto {
  @ApiPropertyOptional({ description: 'Page number', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}