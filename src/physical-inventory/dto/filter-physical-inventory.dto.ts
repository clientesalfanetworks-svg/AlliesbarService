import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsInt, IsString, IsDateString, IsBoolean, IsNumber, Min, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { CategoryBottleClient, TypeBottleClient } from '../../../prisma/node_modules/.prisma/client-tenant';

export class FilterPhysicalInventoryDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id_user?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id_bottle?: number;

  @ApiPropertyOptional({ example: 'LIQUOR' })
  @IsOptional()
  @IsEnum(CategoryBottleClient)
  category?: CategoryBottleClient;

  @ApiPropertyOptional({ example: 'DARK' })
  @IsOptional()
  @IsEnum(TypeBottleClient)
  type?: TypeBottleClient;

  @ApiPropertyOptional({ example: '2026-02-01' })
  @IsOptional()
  @IsDateString()
  date_from?: string;

  @ApiPropertyOptional({ example: '2026-02-28' })
  @IsOptional()
  @IsDateString()
  date_to?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  activatePaginated?: boolean;

  @ApiPropertyOptional({ example: 'search term' })
  @IsOptional()
  @IsString()
  search?: string;
}

export class PaginatedPhysicalInventoryQueryDto extends FilterPhysicalInventoryDto {
  @ApiPropertyOptional({ description: 'Página actual', default: 1, minimum: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Elementos por página', default: 10, minimum: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  limit?: number;
}
