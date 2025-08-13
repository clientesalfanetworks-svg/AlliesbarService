import { ApiHideProperty, ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePqrDto {
  @ApiPropertyOptional({ description: 'Mensaje adicional del cliente' })
  message?: string;

  @ApiHideProperty()
  id_client: number;

  @ApiHideProperty()
  id_user_client: number;

  @ApiProperty({ example: '083664107360', description: 'Código UPC de la botella sugerida' })
  upc: string;

  @ApiProperty({ example: 'Glenfiddich Original 12yr Single Malt Scotch Whisky', description: 'Nombre de la botella sugerida' })
  bottle_name: string;

  @ApiProperty({ example: 'Glenfiddich', description: 'Marca de la botella sugerida' })
  bottle_brand: string;

  @ApiProperty({ example: 'Single Malt Scotch Whisky', description: 'Tipo de la botella sugerida' })
  bottle_type: string;

  @ApiProperty({ example: 'Whiskey', description: 'Categoría de la botella sugerida' })
  bottle_category: string;

  @ApiProperty({ example: 750, description: 'Volumen en mililitros de la botella sugerida' })
  bottle_volume_ml: number;

  @ApiPropertyOptional({ example: 30, description: 'Altura en cm de la botella sugerida (opcional)' })
  bottle_height_cm?: number;

  @ApiProperty({ example: 'Tawny Rose', description: 'Color de la botella sugerida' })
  bottle_color: string;

  @ApiProperty({ example: 'Scotland', description: 'País de origen de la botella sugerida' })
  bottle_country: string;

  @ApiProperty({ example: 'Scotland', description: 'Lugar de fabricación de la botella sugerida' })
  bottle_manufacture: string;

  @ApiProperty({ example: 34.98, description: 'Precio de venta sugerido de la botella' })
  bottle_retail_price: number;
}