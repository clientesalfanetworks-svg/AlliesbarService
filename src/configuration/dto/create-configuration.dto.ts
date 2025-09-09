import { ApiHideProperty, ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateConfigurationDto {
  @ApiProperty({ description: 'Impuesto de la bebida (string)', example: '18%' })
  @IsString()
  @IsNotEmpty()
  beverage_tax: string;

  @ApiProperty({ description: 'Stock por defecto', example: 100 })
  @IsNumber()
  @Type(() => Number)
  @Min(0)
  stock: number;

  @ApiProperty({ description: 'Etiqueta del nombre', example: 'Etiqueta estándar' })
  @IsString()
  @IsNotEmpty()
  name_label: string;

  @ApiPropertyOptional({ description: 'Mensaje al vender', example: 'Gracias por su compra' })
  @IsString()
  message_sale: string;

  @ApiHideProperty()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  id_user: number;
}