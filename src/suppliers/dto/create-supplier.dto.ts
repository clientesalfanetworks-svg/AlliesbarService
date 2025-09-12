import { ApiHideProperty, ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsNotEmpty,
    IsOptional,
    IsString,
    IsEmail,
    Matches,
    IsNumber,
} from 'class-validator';

export class CreateSupplierDto {
    @ApiProperty({ description: 'Supplier name', example: 'Distribuciones S.A.' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ description: 'Contact person', example: 'Juan Pérez' })
    @IsString()
    @IsNotEmpty()
    person_contact: string;

    @ApiProperty({ description: 'Phone number', example: '+573001234567' })
    @IsString()
    @Matches(/^[\d+\-\s()]{6,25}$/, { message: 'phone tiene formato inválido' })
    phone: string;

    @ApiPropertyOptional({ description: 'Email', example: 'contact@distribuciones.com' })
    @IsOptional()
    @IsEmail()
    email: string;

    @ApiPropertyOptional({ description: 'Address', example: 'Calle Falsa 123' })
    @IsString()
    address: string;

    @ApiPropertyOptional({ description: 'City', example: 'Bogotá' })
    @IsString()
    city: string;

    @ApiPropertyOptional({ description: 'Country', example: 'Colombia' })
    @IsString()
    country: string;

    @ApiPropertyOptional({ description: 'RFC / NIF / Tax id', example: 'JPD123456789' })
    @IsString()
    rfc_nif: string;

    @ApiHideProperty()
    @IsOptional()
    id_user: number;
}