import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class LookupUpcDto {
  @ApiProperty({
    example: '083664107360',
    description: 'Código UPC de la botella (12 o 13 dígitos numéricos)'
  })
  @IsString()
  upc: string;
}