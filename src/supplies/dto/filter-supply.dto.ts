import { ApiPropertyOptional } from '@nestjs/swagger';
import { TypeSupplies } from '../../../prisma/node_modules/.prisma/client-tenant';
import {
  IsOptional,
  IsInt,
  IsString,
  IsEnum,
  IsDateString,
  IsBoolean,
  IsNumber,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class FilterSupplyDto {
  @ApiPropertyOptional({ example: 1, description: 'Supply ID' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id?: number;

  @ApiPropertyOptional({ example: 1, description: 'User ID who created the supply' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id_user?: number;

  @ApiPropertyOptional({ example: 'Lima', description: 'Filter by name (startsWith, case-insensitive)' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: `${Object.values(TypeSupplies).join(', ')}`, description: 'Type of supply' })
  @IsOptional()
  @IsEnum(TypeSupplies)
  type?: TypeSupplies;

  @ApiPropertyOptional({ example: '2025-01-01', description: 'Expiration date from (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  expiration_date_from?: string;

  @ApiPropertyOptional({ example: '2025-12-31', description: 'Expiration date to (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  expiration_date_to?: string;

  @ApiPropertyOptional({ example: true, description: 'If false, returns all records without pagination' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  activatePaginated?: boolean;

  @ApiPropertyOptional({ example: 'limon', description: 'Generic search across id/name' })
  @IsOptional()
  @IsString()
  search?: string;
}

export class PaginatedSupplyQueryDto extends FilterSupplyDto {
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