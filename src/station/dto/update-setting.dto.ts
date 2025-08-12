import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, Min } from 'class-validator';

export class UpdateSettingsBottleDto {
  data: ItemDto[];
}

class ItemDto {
  @Min(0)
  @IsNotEmpty()
  @ApiProperty({
    description: 'Id de la setting de  bottle-station',
    example: 3,
    type: 'integer',
  })
  id: number;

  @Min(0)
  @IsNotEmpty()
  @ApiProperty({
    description:
      'Cantidad minima en stock de esa botella en la estacion para generar alertas',
    example: 6,
    type: 'integer',
  })
  min_stock: number;
}
