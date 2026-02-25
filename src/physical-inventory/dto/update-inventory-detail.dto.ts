import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateInventoryDetailDto {
  @ApiPropertyOptional({ example: 15, description: 'Updated quantity' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  quantity?: number;

  @ApiPropertyOptional({ example: 18.5, description: 'Updated unit cost' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  cost?: number;
}
