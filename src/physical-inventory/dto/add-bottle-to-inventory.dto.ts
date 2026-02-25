import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNumber, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class AddBottleToInventoryDto {
  @ApiProperty({ example: 1, description: 'Bottle ID to add' })
  @Type(() => Number)
  @IsInt()
  id_bottle: number;

  @ApiProperty({ example: 10, description: 'Quantity to add' })
  @Type(() => Number)
  @IsNumber()
  quantity: number;

  @ApiProperty({ example: 15.5, description: 'Unit cost', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  cost?: number;
}
