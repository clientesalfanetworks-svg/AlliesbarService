import { ApiHideProperty, ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CategoryBottle, Color, TypeBottle } from '@prisma/client';
import { IsEnum, IsNumber, IsString } from 'class-validator';

export class CreatePqrDto {
  @ApiPropertyOptional({ description: 'Mensaje adicional del cliente' })
  message?: string;

  @ApiHideProperty()
  id_client: number;

  @ApiHideProperty()
  id_user_client: number;

  @ApiProperty({ example: '083664107360', description: 'Código UPC de la botella sugerida' })
  @IsString()
  upc: string;

  @ApiProperty({ example: 'Glenfiddich Original 12yr Single Malt Scotch Whisky', description: 'Nombre de la botella sugerida' })
  @IsString()
  bottle_name: string;

  @ApiProperty({ example: 'Glenfiddich', description: 'Marca de la botella sugerida' })
  @IsString()
  bottle_brand: string;

  @ApiProperty({ example: `${Object.values(TypeBottle).join(', ')}` })
  @IsString()
  @IsEnum(TypeBottle, {
    message: `type debe ser uno de los siguientes valores: ${Object.values(TypeBottle).join(', ')}`
  })
  bottle_type: TypeBottle;

  @ApiProperty({ example: `${Object.values(CategoryBottle).join(', ')}` })
  @IsEnum(CategoryBottle, {
    message: `category debe ser uno de los siguientes valores: ${Object.values(CategoryBottle).join(', ')}`
  })
  @IsString()
  bottle_category: CategoryBottle;

  @ApiProperty({ example: 750, description: 'Volumen en mililitros de la botella sugerida' })
  @IsNumber()
  bottle_volume_ml: number;

  @ApiPropertyOptional({ example: 30, description: 'Altura en cm de la botella sugerida (opcional)' })
  @IsNumber()
  bottle_height_cm?: number;

  @ApiProperty({ example: `${Object.values(Color).join(', ')}` })
  @IsEnum(Color, {
    message: `color debe ser uno de los siguientes valores: ${Object.values(Color).join(', ')}`
  })
  @IsString()
  bottle_color: Color;

  @ApiProperty({ example: 'Scotland', description: 'País de origen de la botella sugerida' })
  @IsString()
  bottle_country: string;

  @ApiProperty({ example: 'Scotland', description: 'Lugar de fabricación de la botella sugerida' })
  @IsString()
  bottle_manufacture: string;

  @ApiProperty({ example: 34.98, description: 'Precio de venta sugerido de la botella' })
  @IsNumber()
  bottle_retail_price: number;
}