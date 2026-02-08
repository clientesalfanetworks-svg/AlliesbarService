import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePhysicalInventoryDto {
  @ApiProperty({ example: '2026-02-07' })
  @IsDateString()
  date: string;

  @ApiProperty({ example: '14:30' })
  @IsString()
  time: string;

  @ApiProperty({ example: 2 })
  @Type(() => Number)
  @IsNumber()
  quantity: number;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsNumber()
  id_bottle: number;

  @ApiProperty({ example: 12.5 })
  @IsOptional()
  @Type(() => Number)
  cost?: number;

  @IsOptional()
  @Type(() => Number)
  id_user?: number;
}
