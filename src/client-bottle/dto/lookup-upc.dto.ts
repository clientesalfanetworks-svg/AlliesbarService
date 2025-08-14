import { ApiProperty } from '@nestjs/swagger';

export class LookupUpcDto {
  @ApiProperty({
    example: '083664107360',
    description: 'Código UPC de la botella (12 o 13 dígitos numéricos)'
  })
  upc: string;
}