import { ApiHideProperty, ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CategoryCocktailMenu, Status } from '../../../prisma/node_modules/.prisma/client-tenant';
import { IsString, IsNumber, IsBoolean, IsEnum, IsOptional, IsInt, IsArray, ValidateNested, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';

class CocktailBottleDto {
  @ApiProperty({ description: 'Bottle ID', example: 1 })
  @IsInt()
  id_bottle: number;

  @ApiProperty({ description: 'Amount in milliliters', example: 45 })
  @IsNumber()
  amount_ml: number;
}

class CocktailSupplyDto {
  @ApiProperty({ description: 'Supply ID', example: 1 })
  @IsInt()
  id_supplies: number;
}

export class CreateCocktailMenuDto {
    @ApiProperty({ description: 'Cocktail name', example: 'Mojito' })
    @IsString()
    name: string;

    @ApiProperty({ description: 'Sale price', example: 12.5 })
    @Type(() => Number)
    @IsNumber()
    price_sale: number;

    @ApiProperty({ description: 'Cost', example: 6.0 })
    @Type(() => Number)
    @IsNumber()
    cost: number;

    @ApiPropertyOptional({ description: 'Photo URL or path', example: 'https://cdn.example.com/mojito.jpg' })
    @IsOptional()
    @IsString()
    photo?: string;

    @ApiProperty({ description: 'Is the cocktail alcoholic', example: true })
    @IsBoolean()
    isAlcoholic: boolean;

    @ApiProperty({ example: `${Object.values(CategoryCocktailMenu).join(', ')}` })
    @IsEnum(CategoryCocktailMenu, {
        message: `category must be one of: ${Object.values(CategoryCocktailMenu).join(', ')}`,
    })
    category: CategoryCocktailMenu;

    @ApiPropertyOptional({ example: `${Object.values(Status).join(', ')}` })
    @IsOptional()
    @IsEnum(Status)
    status: Status;

    @ApiProperty({ description: 'Bottles to use in cocktail', type: [CocktailBottleDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CocktailBottleDto)
    @ArrayMinSize(0)
    bottles?: CocktailBottleDto[];

    @ApiProperty({ description: 'Supplies to use in cocktail', type: [CocktailSupplyDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CocktailSupplyDto)
    @ArrayMinSize(0)
    supplies?: CocktailSupplyDto[];

    @ApiHideProperty()
    @IsOptional()
    @IsInt()
    id_user: number;
}