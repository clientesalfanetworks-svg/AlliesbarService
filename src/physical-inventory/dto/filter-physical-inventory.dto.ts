import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsInt, IsString, IsDateString, IsBoolean, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class FilterPhysicalInventoryDto {
  @ApiPropertyOptional({ example: 1, description: 'Physical Inventory ID' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id?: number;

  @ApiPropertyOptional({ example: 1, description: 'User ID who created the inventory' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id_user?: number;

  @ApiPropertyOptional({ example: 1, description: 'Bottle ID (searches in details)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id_bottle?: number;

  @ApiPropertyOptional({ example: 1, description: 'Station/Counter ID where inventory was taken' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id_station?: number;

  @ApiPropertyOptional({ example: true, description: 'Filter by baseline inventory' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  is_baseline?: boolean;

  @ApiPropertyOptional({ example: '2026-02-01', description: 'Start date for range filter' })
  @IsOptional()
  @IsDateString()
  date_from?: string;

  @ApiPropertyOptional({ example: '2026-02-28', description: 'End date for range filter' })
  @IsOptional()
  @IsDateString()
  date_to?: string;

  @ApiPropertyOptional({ example: true, description: 'Enable pagination (default: true)' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  activatePaginated?: boolean;

  @ApiPropertyOptional({ example: 'search term', description: 'Search in user name/email or bottle name' })
  @IsOptional()
  @IsString()
  search?: string;
}

export class PaginatedPhysicalInventoryQueryDto extends FilterPhysicalInventoryDto {
  @ApiPropertyOptional({ description: 'Current page', default: 1, minimum: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', default: 10, minimum: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  limit?: number;
}
