import { ApiPropertyOptional } from '@nestjs/swagger';
import { CategoryCocktailMenu, Status } from '../../../prisma/node_modules/.prisma/client-tenant';
import {
  IsOptional,
  IsInt,
  IsString,
  IsEnum,
  IsBoolean,
  IsNumber,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class FilterCocktailDto {
  @ApiPropertyOptional({ example: 1, description: 'Cocktail ID' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id?: number;

  @ApiPropertyOptional({ example: 1, description: 'User ID who created the cocktail' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id_user?: number;

  @ApiPropertyOptional({ example: 'Mojito', description: 'Filter by name (contains, case-insensitive)' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: `${Object.values(CategoryCocktailMenu).join(', ')}`, description: 'Category of the cocktail' })
  @IsOptional()
  @IsEnum(CategoryCocktailMenu)
  category?: CategoryCocktailMenu;

  @ApiPropertyOptional({ example: `${Object.values(Status).join(', ')}`, description: 'Status of the cocktail' })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;

  @ApiPropertyOptional({ example: true, description: 'Is alcoholic' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isAlcoholic?: boolean;

  @ApiPropertyOptional({ example: 5, description: 'Minimum sale price' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  price_sale_min?: number;

  @ApiPropertyOptional({ example: 20, description: 'Maximum sale price' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  price_sale_max?: number;

  @ApiPropertyOptional({ example: true, description: 'If false, returns all records without pagination (default true)' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  activatePaginated?: boolean;

  @ApiPropertyOptional({ example: 'mojito', description: 'Generic search across id/name' })
  @IsOptional()
  @IsString()
  search?: string;
}

export class PaginatedCocktailQueryDto extends FilterCocktailDto {
  @ApiPropertyOptional({ description: 'Current page', default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', default: 10, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number;
}