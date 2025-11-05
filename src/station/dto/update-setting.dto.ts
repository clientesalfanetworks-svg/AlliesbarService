import { ApiProperty } from '@nestjs/swagger';
import { IsArray, ValidateNested, IsInt, Min, IsOptional, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

class ItemDto {
  @IsInt()
  @Min(0)
  @ApiProperty({
    description: 'Id de la setting de bottle-station',
    example: 3,
    type: 'integer',
  })
  id: number;

  @IsInt()
  @Min(0)
  @ApiProperty({
    description:
      'Cantidad minima en stock de esa botella en la estacion para generar alertas',
    example: 6,
    type: 'integer',
  })
  min_stock: number;
}

export class UpdateSettingsBottleDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemDto)
  @ApiProperty({ type: [ItemDto], description: 'Array de settings a actualizar' })
  data: ItemDto[];
}