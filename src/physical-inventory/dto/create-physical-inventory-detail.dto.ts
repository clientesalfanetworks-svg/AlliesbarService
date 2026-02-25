import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePhysicalInventoryDetailDto {
  @ApiProperty({ example: 1, description: 'Bottle ID' })
  @Type(() => Number)
  @IsNumber()
  id_bottle: number;

  @ApiProperty({ example: 10.5, description: 'Quantity in bottles' })
  @Type(() => Number)
  @IsNumber()
  quantity: number;

  @ApiProperty({ example: 15.5, description: 'Unit cost (optional)', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  cost?: number;
}
